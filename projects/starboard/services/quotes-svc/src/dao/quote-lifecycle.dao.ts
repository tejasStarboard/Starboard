import { members } from "@workspace/db/auth-schema"
import {
  chargeLines,
  quoteRecords,
  rfqs,
  type QuoteRecordInsert,
} from "@workspace/db/schema/quotes"
import {
  applyTierToBuy,
  isQuoteStatus,
  parseNumeric,
  quoteStatusCapabilities,
  sumChargeLines,
  toNumericString,
  type ChargeLineInput,
  type PricingTierConstraints,
} from "@workspace/quotes"
import { and, eq } from "drizzle-orm"

import { readChargeLineDetails } from "./quote-details-read"
import { fxColumns } from "./quote-fx-columns"
import type { QuoteStore } from "./quote-store"
import { appendEvent } from "./quote-tx"
import {
  QuoteInvalidTransitionError,
  QuoteNotEditableError,
  QuoteNotFoundError,
} from "./quote.errors"
import type {
  ApplyPricingTierInput,
  QuoteDetail,
  SetOutcomeInput,
  SetOwnerInput,
  SetStatusInput,
} from "./quote.types"

export class QuoteLifecycleDao {
  constructor(private readonly store: QuoteStore) {}

  async applyPricingTier(input: ApplyPricingTierInput): Promise<QuoteDetail> {
    return this.store.db.transaction(async (tx) => {
      const [existing] = await tx
        .select()
        .from(quoteRecords)
        .where(
          and(
            eq(quoteRecords.id, input.quoteId),
            eq(quoteRecords.orgId, input.orgId)
          )
        )
        .limit(1)

      if (!existing) throw new QuoteNotFoundError()
      if (!quoteStatusCapabilities(existing.status).editable) {
        throw new QuoteNotEditableError(existing.status)
      }

      const before = await this.store.assembleDetailForTx(
        tx,
        input.orgId,
        input.quoteId
      )
      if (!before) throw new QuoteNotFoundError()

      const tier: PricingTierConstraints | null = input.pricingTierId
        ? {
            marginMode: input.marginMode,
            marginValue: parseNumeric(input.marginValue),
            minMarginPct:
              input.minMarginPct == null
                ? null
                : parseNumeric(input.minMarginPct),
            maxMarginPct:
              input.maxMarginPct == null
                ? null
                : parseNumeric(input.maxMarginPct),
          }
        : null

      const lines = await tx
        .select()
        .from(chargeLines)
        .where(eq(chargeLines.quoteId, input.quoteId))

      const rollupInputs: ChargeLineInput[] = []

      for (const line of lines) {
        const details = readChargeLineDetails(line.details)
        const buy = parseNumeric(line.buyAmount)
        if (!line.includedInTotal || buy <= 0) {
          rollupInputs.push({
            currency: line.currency,
            buyAmount: buy,
            sellAmount: parseNumeric(line.sellAmount),
            quantity: parseNumeric(details.quantity),
            calcMethod: details.calcMethod,
            includedInTotal: line.includedInTotal,
          })
          continue
        }

        const applied = applyTierToBuy(buy, tier)
        await tx
          .update(chargeLines)
          .set({
            sellAmount: toNumericString(applied.sell),
            marginMode: applied.dial.mode,
            marginValue: toNumericString(applied.dial.value),
            marginSource: applied.marginSource,
            pricingTierId: input.pricingTierId,
          })
          .where(eq(chargeLines.id, line.id))

        rollupInputs.push({
          currency: line.currency,
          buyAmount: buy,
          sellAmount: applied.sell,
          quantity: parseNumeric(details.quantity),
          calcMethod: details.calcMethod,
          includedInTotal: line.includedInTotal,
        })
      }

      const fxRates = input.fxRates ?? {
        base: existing.displayCurrency,
        rates: {},
      }
      const totals = sumChargeLines(rollupInputs, fxRates)
      const nextVersion = existing.version + 1

      const [quoteRow] = await tx
        .update(quoteRecords)
        .set({
          version: nextVersion,
          pricingTierId: input.pricingTierId,
          pricingTierNameSnapshot: input.pricingTierName,
          totalSellAmount: toNumericString(totals.sell),
          totalBuyAmount: toNumericString(totals.buy),
          ...fxColumns(fxRates),
          totalsAsOfVersion: nextVersion,
          updatedAt: new Date(),
        })
        .where(eq(quoteRecords.id, existing.id))
        .returning()

      const [rfqRow] = await tx
        .select()
        .from(rfqs)
        .where(eq(rfqs.id, existing.rfqId))
        .limit(1)

      await appendEvent(tx, {
        orgId: input.orgId,
        quoteId: existing.id,
        type: "pricing_applied",
        actorUserId: input.actorUserId ?? null,
        payload: {
          pricingTierId: input.pricingTierId,
          pricingTierName: input.pricingTierName,
        },
      })

      if (!quoteRow || !rfqRow) throw new Error("quote missing after pricing")
      const detail = await this.store.assembleDetailTx(tx, quoteRow, rfqRow)
      await this.store.appendHistory(tx, {
        orgId: input.orgId,
        quoteId: existing.id,
        type: "pricing_applied",
        actorUserId: input.actorUserId ?? null,
        payload: {
          pricingTierId: input.pricingTierId,
          pricingTierName: input.pricingTierName,
        },
        before,
        after: detail,
      })
      return detail
    })
  }

  async setOutcome(input: SetOutcomeInput): Promise<QuoteDetail> {
    return this.store.db.transaction(async (tx) => {
      const [existing] = await tx
        .select()
        .from(quoteRecords)
        .where(
          and(
            eq(quoteRecords.id, input.quoteId),
            eq(quoteRecords.orgId, input.orgId)
          )
        )
        .limit(1)

      if (!existing) throw new QuoteNotFoundError()

      if (!quoteStatusCapabilities(existing.status).canSetOutcome) {
        throw new QuoteInvalidTransitionError(existing.status, input.status)
      }

      const before = await this.store.assembleDetailForTx(
        tx,
        input.orgId,
        input.quoteId
      )
      if (!before) throw new QuoteNotFoundError()

      const now = new Date()
      const patch: Partial<QuoteRecordInsert> = {
        status: input.status,
        outcomeReason: input.reason ?? null,
        updatedAt: now,
        wonAt: null,
        lostAt: null,
        expiredAt: null,
      }
      if (input.status === "won") patch.wonAt = now
      if (input.status === "loss") patch.lostAt = now
      if (input.status === "expired") patch.expiredAt = now

      const [quoteRow] = await tx
        .update(quoteRecords)
        .set(patch)
        .where(eq(quoteRecords.id, existing.id))
        .returning()

      await appendEvent(tx, {
        orgId: input.orgId,
        quoteId: existing.id,
        type: "outcome",
        payload: {
          status: input.status,
          reason: input.reason ?? null,
        },
      })

      const [rfqRow] = await tx
        .select()
        .from(rfqs)
        .where(eq(rfqs.id, existing.rfqId))
        .limit(1)

      if (!quoteRow || !rfqRow) throw new Error("quote missing after outcome")
      const detail = await this.store.assembleDetailTx(tx, quoteRow, rfqRow)
      await this.store.appendHistory(tx, {
        orgId: input.orgId,
        quoteId: existing.id,
        type: "outcome",
        payload: {
          status: input.status,
          reason: input.reason ?? null,
        },
        before,
        after: detail,
      })
      return detail
    })
  }

  async setStatus(input: SetStatusInput): Promise<QuoteDetail> {
    if (!isQuoteStatus(input.status)) {
      throw new QuoteInvalidTransitionError("unknown", input.status)
    }

    return this.store.db.transaction(async (tx) => {
      const [existing] = await tx
        .select()
        .from(quoteRecords)
        .where(
          and(
            eq(quoteRecords.id, input.quoteId),
            eq(quoteRecords.orgId, input.orgId)
          )
        )
        .limit(1)

      if (!existing) throw new QuoteNotFoundError()

      const before = await this.store.assembleDetailForTx(
        tx,
        input.orgId,
        input.quoteId
      )
      if (!before) throw new QuoteNotFoundError()

      if (existing.status === input.status) {
        const [rfqRow] = await tx
          .select()
          .from(rfqs)
          .where(eq(rfqs.id, existing.rfqId))
          .limit(1)
        if (!rfqRow) throw new Error("rfq missing")
        return this.store.assembleDetailTx(tx, existing, rfqRow)
      }

      const now = new Date()
      const patch: Partial<QuoteRecordInsert> = {
        status: input.status,
        updatedAt: now,
        wonAt: null,
        lostAt: null,
        expiredAt: null,
      }
      if (input.status === "won") patch.wonAt = now
      if (input.status === "loss") patch.lostAt = now
      if (input.status === "expired") patch.expiredAt = now
      if (input.status === "sent" && !existing.sentAt) patch.sentAt = now
      if (quoteStatusCapabilities(input.status).outcome) {
        patch.outcomeReason = null
      }

      const [quoteRow] = await tx
        .update(quoteRecords)
        .set(patch)
        .where(eq(quoteRecords.id, existing.id))
        .returning()

      const eventType = quoteStatusCapabilities(input.status).outcome
        ? "outcome"
        : input.status === "sent"
          ? "sent"
          : "saved"

      await appendEvent(tx, {
        orgId: input.orgId,
        quoteId: existing.id,
        type: eventType,
        actorUserId: input.actorUserId ?? null,
        payload: {
          status: input.status,
          previousStatus: existing.status,
        },
      })

      const [rfqRow] = await tx
        .select()
        .from(rfqs)
        .where(eq(rfqs.id, existing.rfqId))
        .limit(1)

      if (!quoteRow || !rfqRow) throw new Error("quote missing after status")
      const detail = await this.store.assembleDetailTx(tx, quoteRow, rfqRow)
      await this.store.appendHistory(tx, {
        orgId: input.orgId,
        quoteId: existing.id,
        type: eventType,
        actorUserId: input.actorUserId ?? null,
        payload: {
          status: input.status,
          previousStatus: existing.status,
        },
        before,
        after: detail,
      })
      return detail
    })
  }

  async setOwner(input: SetOwnerInput): Promise<QuoteDetail> {
    return this.store.db.transaction(async (tx) => {
      const [existing] = await tx
        .select()
        .from(quoteRecords)
        .where(
          and(
            eq(quoteRecords.id, input.quoteId),
            eq(quoteRecords.orgId, input.orgId)
          )
        )
        .limit(1)

      if (!existing) throw new QuoteNotFoundError()

      const before = await this.store.assembleDetailForTx(
        tx,
        input.orgId,
        input.quoteId
      )
      if (!before) throw new QuoteNotFoundError()

      if (input.ownerUserId) {
        const [member] = await tx
          .select({ userId: members.userId })
          .from(members)
          .where(
            and(
              eq(members.organizationId, input.orgId),
              eq(members.userId, input.ownerUserId)
            )
          )
          .limit(1)
        if (!member) {
          throw new QuoteInvalidTransitionError(
            existing.ownerUserId ?? "none",
            input.ownerUserId
          )
        }
      }

      if ((existing.ownerUserId ?? null) === (input.ownerUserId ?? null)) {
        const [rfqRow] = await tx
          .select()
          .from(rfqs)
          .where(eq(rfqs.id, existing.rfqId))
          .limit(1)
        if (!rfqRow) throw new Error("rfq missing")
        return this.store.assembleDetailTx(tx, existing, rfqRow)
      }

      const [quoteRow] = await tx
        .update(quoteRecords)
        .set({
          ownerUserId: input.ownerUserId,
          updatedAt: new Date(),
        })
        .where(eq(quoteRecords.id, existing.id))
        .returning()

      await appendEvent(tx, {
        orgId: input.orgId,
        quoteId: existing.id,
        type: "saved",
        actorUserId: input.actorUserId ?? null,
        payload: {
          ownerUserId: input.ownerUserId,
          previousOwnerUserId: existing.ownerUserId,
        },
      })

      const [rfqRow] = await tx
        .select()
        .from(rfqs)
        .where(eq(rfqs.id, existing.rfqId))
        .limit(1)

      if (!quoteRow || !rfqRow) throw new Error("quote missing after owner")
      const detail = await this.store.assembleDetailTx(tx, quoteRow, rfqRow)
      await this.store.appendHistory(tx, {
        orgId: input.orgId,
        quoteId: existing.id,
        type: "saved",
        actorUserId: input.actorUserId ?? null,
        payload: {
          ownerUserId: input.ownerUserId,
          previousOwnerUserId: existing.ownerUserId,
        },
        before,
        after: detail,
      })
      return detail
    })
  }
}
