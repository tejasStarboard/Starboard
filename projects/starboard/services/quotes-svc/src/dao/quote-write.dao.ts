import {
  defaultQuoteValidityPeriod,
  formatDocumentNumber,
  quoteStatusCapabilities,
} from "@workspace/quotes"
import {
  orgCounters,
  quoteRecords,
  quoteSends,
  rfqs,
  type QuoteRecordRow,
} from "@workspace/db/schema/quotes"
import { and, eq, sql } from "drizzle-orm"

import { replaceQuoteContent } from "./quote-content"
import { quoteDocumentFromWrite } from "./quote-details-write"
import { fxColumns } from "./quote-fx-columns"
import type { QuoteStore } from "./quote-store"
import {
  allocateShortId,
  appendEvent,
  isUniqueViolation,
  parseOptionalDate,
} from "./quote-tx"
import {
  QuoteNotEditableError,
  QuoteNotFoundError,
  QuoteInvalidTransitionError,
} from "./quote.errors"
import type {
  CreateDraftInput,
  QuoteDetail,
  SaveDraftInput,
  SendQuoteInput,
} from "./quote.types"

export class QuoteWriteDao {
  constructor(private readonly store: QuoteStore) {}

  async createDraft(input: CreateDraftInput): Promise<QuoteDetail> {
    return this.store.db.transaction(async (tx) => {
      const [counters] = await tx
        .insert(orgCounters)
        .values({
          orgId: input.orgId,
          nextRfqSeq: 2,
          nextQuoteSeq: 2,
        })
        .onConflictDoUpdate({
          target: orgCounters.orgId,
          set: {
            nextRfqSeq: sql`${orgCounters.nextRfqSeq} + 1`,
            nextQuoteSeq: sql`${orgCounters.nextQuoteSeq} + 1`,
            updatedAt: new Date(),
          },
        })
        .returning({
          nextRfqSeq: orgCounters.nextRfqSeq,
          nextQuoteSeq: orgCounters.nextQuoteSeq,
        })

      const rfqSeq = (counters?.nextRfqSeq ?? 2) - 1
      const quoteSeq = (counters?.nextQuoteSeq ?? 2) - 1
      const rfqNumber = formatDocumentNumber("RFQ", rfqSeq)
      const quoteNumber = formatDocumentNumber("Q", quoteSeq)
      const shortId = await allocateShortId(tx, input.orgId)

      const [rfqRow] = await tx
        .insert(rfqs)
        .values({
          orgId: input.orgId,
          rfqNumber,
          source: input.source ?? "manual",
          subject: input.subject ?? null,
          customerCompanyId: input.customerCompanyId ?? null,
          customerNameSnapshot: input.customerNameSnapshot ?? null,
          customerEmailSnapshot: input.customerEmailSnapshot ?? null,
          createdByUserId: input.userId,
        })
        .returning()

      if (!rfqRow) throw new Error("failed to create rfq")

      const { validFrom, validTo } = defaultQuoteValidityPeriod()

      let quoteRow: QuoteRecordRow | undefined
      try {
        ;[quoteRow] = await tx
          .insert(quoteRecords)
          .values({
            orgId: input.orgId,
            rfqId: rfqRow.id,
            quoteNumber,
            shortId,
            status: "draft",
            version: 1,
            displayCurrency: input.displayCurrency ?? "USD",
            details: quoteDocumentFromWrite({
              incoterm: input.incoterm ?? null,
              commodity: null,
              lanes: [
                {
                  sortOrder: 0,
                  cargos: [],
                  legs: [{ sortOrder: 0, chargeLines: [] }],
                },
              ],
            }).details,
            customerCompanyId: input.customerCompanyId ?? null,
            customerNameSnapshot: input.customerNameSnapshot ?? null,
            customerEmailSnapshot: input.customerEmailSnapshot ?? null,
            ownerUserId: input.userId,
            validFrom,
            validTo,
            totalSellAmount: "0.0000",
            totalBuyAmount: "0.0000",
            totalsAsOfVersion: 1,
          })
          .returning()
      } catch (err) {
        if (isUniqueViolation(err)) {
          throw new Error("failed to create quote: short_id collision")
        }
        throw err
      }

      if (!quoteRow) throw new Error("failed to create quote")

      await tx
        .update(rfqs)
        .set({
          currentQuoteId: quoteRow.id,
          updatedAt: new Date(),
        })
        .where(eq(rfqs.id, rfqRow.id))

      await appendEvent(tx, {
        orgId: input.orgId,
        quoteId: quoteRow.id,
        type: "created",
        actorUserId: input.userId,
        payload: { quoteNumber, rfqNumber },
      })

      const detail = await this.store.assembleDetailTx(tx, quoteRow, {
        ...rfqRow,
        currentQuoteId: quoteRow.id,
      })
      await this.store.appendHistory(tx, {
        orgId: input.orgId,
        quoteId: quoteRow.id,
        type: "created",
        actorUserId: input.userId,
        payload: { quoteNumber, rfqNumber },
        before: null,
        after: detail,
      })
      return detail
    })
  }

  async saveDraft(input: SaveDraftInput): Promise<QuoteDetail> {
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

      if (!existing) {
        throw new QuoteNotFoundError()
      }
      if (!quoteStatusCapabilities(existing.status).editable) {
        throw new QuoteNotEditableError(existing.status)
      }

      const before = await this.store.assembleDetailForTx(
        tx,
        input.orgId,
        input.quoteId
      )
      if (!before) throw new QuoteNotFoundError()

      const nextVersion = existing.version + 1

      await tx
        .update(quoteRecords)
        .set({
          version: nextVersion,
          displayCurrency: input.displayCurrency ?? existing.displayCurrency,
          validFrom: parseOptionalDate(input.validFrom, existing.validFrom),
          validTo: parseOptionalDate(input.validTo, existing.validTo),
          customerCompanyId: input.customerCompanyId ?? null,
          customerNameSnapshot: input.customerNameSnapshot ?? null,
          customerEmailSnapshot: input.customerEmailSnapshot ?? null,
          customerCompanyType: input.customerCompanyType ?? null,
          labels: input.labels ?? [],
          totalSellAmount: input.totalSellAmount,
          totalBuyAmount: input.totalBuyAmount,
          ...fxColumns(input.fxRates),
          totalsAsOfVersion: nextVersion,
          updatedAt: new Date(),
        })
        .where(eq(quoteRecords.id, input.quoteId))

      if (input.subject !== undefined) {
        await tx
          .update(rfqs)
          .set({
            subject: input.subject,
            customerCompanyId: input.customerCompanyId ?? null,
            customerNameSnapshot: input.customerNameSnapshot ?? null,
            customerEmailSnapshot: input.customerEmailSnapshot ?? null,
            updatedAt: new Date(),
          })
          .where(eq(rfqs.id, existing.rfqId))
      }

      await replaceQuoteContent(
        tx,
        input.quoteId,
        input.lanes,
        input.chargeLines,
        {
          incoterm: input.incoterm ?? null,
          commodity: input.commodity ?? null,
        }
      )

      const [quoteRow] = await tx
        .select()
        .from(quoteRecords)
        .where(eq(quoteRecords.id, input.quoteId))
        .limit(1)
      const [rfqRow] = await tx
        .select()
        .from(rfqs)
        .where(eq(rfqs.id, existing.rfqId))
        .limit(1)

      if (!quoteRow || !rfqRow) throw new Error("quote missing after save")

      const detail = await this.store.assembleDetailTx(tx, quoteRow, rfqRow)
      await appendEvent(tx, {
        orgId: input.orgId,
        quoteId: input.quoteId,
        type: "saved",
        actorUserId: input.actorUserId ?? null,
        payload: { version: quoteRow.version },
      })
      await this.store.appendHistory(tx, {
        orgId: input.orgId,
        quoteId: input.quoteId,
        type: "saved",
        actorUserId: input.actorUserId ?? null,
        payload: { version: quoteRow.version },
        before,
        after: detail,
      })
      return detail
    })
  }

  async send(input: SendQuoteInput): Promise<QuoteDetail> {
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
      if (!quoteStatusCapabilities(existing.status).sendable) {
        throw new QuoteInvalidTransitionError(existing.status, "sent")
      }

      const before = await this.store.assembleDetailForTx(
        tx,
        input.orgId,
        input.quoteId
      )
      if (!before) throw new QuoteNotFoundError()

      const now = new Date()
      const [sendRow] = await tx
        .insert(quoteSends)
        .values({
          quoteId: existing.id,
          quoteVersion: existing.version,
          sentAt: now,
          actorUserId: input.actorUserId,
          displayCurrency: existing.displayCurrency,
          totalSellAmount: existing.totalSellAmount,
          totalBuyAmount: existing.totalBuyAmount,
        })
        .returning()

      const [quoteRow] = await tx
        .update(quoteRecords)
        .set({
          status: "sent",
          sentAt: now,
          updatedAt: now,
        })
        .where(eq(quoteRecords.id, existing.id))
        .returning()

      await appendEvent(tx, {
        orgId: input.orgId,
        quoteId: existing.id,
        type: "sent",
        actorUserId: input.actorUserId,
        payload: {
          quoteSendId: sendRow?.id ?? null,
          version: existing.version,
        },
      })

      const [rfqRow] = await tx
        .select()
        .from(rfqs)
        .where(eq(rfqs.id, existing.rfqId))
        .limit(1)

      if (!quoteRow || !rfqRow) throw new Error("quote missing after send")
      const detail = await this.store.assembleDetailTx(tx, quoteRow, rfqRow)
      await this.store.appendHistory(tx, {
        orgId: input.orgId,
        quoteId: existing.id,
        type: "sent",
        actorUserId: input.actorUserId,
        payload: {
          quoteSendId: sendRow?.id ?? null,
          version: existing.version,
        },
        before,
        after: detail,
      })
      return detail
    })
  }
}
