import {
  entityHistoryCanRestore,
  rebuildEntityAt,
  type EntityHistoryRecord,
} from "@workspace/audit"
import {
  formatDocumentNumber,
  quoteStatusCapabilities,
} from "@workspace/quotes"
import {
  orgCounters,
  quoteEvents,
  quoteRecords,
  rfqs,
  type QuoteRecordRow,
} from "@workspace/db/schema/quotes"
import { desc, eq, sql } from "drizzle-orm"

import { quoteDetailsFromHeader } from "./quote-details-write"
import {
  detailToSnapshot,
  snapshotMeta,
  snapshotToQuoteDetail,
} from "./quote-history"
import { fxColumns } from "./quote-fx-columns"
import type { QuoteStore } from "./quote-store"
import {
  allocateShortId,
  appendEvent,
  isUniqueViolation,
  parseOptionalDate,
  QUOTE_ENTITY_TYPE,
} from "./quote-tx"
import {
  QuoteInvalidTransitionError,
  QuoteNotEditableError,
  QuoteNotFoundError,
} from "./quote.errors"
import type {
  QuoteDetail,
  QuoteHistoryRecord,
  RestoreHistoryInput,
} from "./quote.types"

function quoteHistoryFromEntity(row: EntityHistoryRecord): QuoteHistoryRecord {
  return {
    id: row.id,
    orgId: row.orgId,
    quoteId: row.entityId,
    type: row.action,
    actorUserId: row.actor,
    payload: row.payload,
    diff: row.diff,
    snapshot: row.snapshot,
    canRestore: false,
    createdAt: row.createdAt,
  }
}

export class QuoteHistoryDao {
  constructor(private readonly store: QuoteStore) {}

  async listHistory(
    orgId: string,
    quoteId: string
  ): Promise<QuoteHistoryRecord[]> {
    return this.store.db.transaction(async (tx) => {
      const detail = await this.store.assembleDetailForTx(tx, orgId, quoteId)
      if (!detail) throw new QuoteNotFoundError()

      const historyQuery = {
        orgId,
        entityType: QUOTE_ENTITY_TYPE,
        entityId: quoteId,
      }
      let rows = (await this.store.history.list(historyQuery, tx)).map(
        quoteHistoryFromEntity
      )

      const events = await tx
        .select()
        .from(quoteEvents)
        .where(eq(quoteEvents.quoteId, quoteId))
        .orderBy(desc(quoteEvents.createdAt))

      const restorableRows = rows.filter(
        (row) => row.snapshot != null || row.diff != null
      )
      const earliestRestorableAt = restorableRows.reduce<number | null>(
        (min, row) => {
          const time = row.createdAt.getTime()
          return min == null || time < min ? time : min
        },
        null
      )
      const backfillKeys = new Set(
        rows
          .filter((row) => row.snapshot == null && row.diff == null)
          .map(
            (row) =>
              `${row.type}|${row.createdAt.toISOString()}|${row.actorUserId ?? ""}`
          )
      )
      let seeded = false

      for (const event of events) {
        const matchedRestorable = restorableRows.some(
          (row) =>
            row.type === event.type &&
            Math.abs(row.createdAt.getTime() - event.createdAt.getTime()) < 5000
        )
        if (matchedRestorable) continue
        const beforeRestorable =
          earliestRestorableAt == null ||
          event.createdAt.getTime() < earliestRestorableAt
        if (!beforeRestorable) continue
        const key = `${event.type}|${event.createdAt.toISOString()}|${event.actorUserId ?? ""}`
        if (backfillKeys.has(key)) continue
        await this.store.history.append(
          {
            orgId,
            entityType: QUOTE_ENTITY_TYPE,
            entityId: quoteId,
            action: event.type,
            actor: event.actorUserId,
            payload: event.payload,
            snapshot: null,
            diff: null,
            createdAt: event.createdAt,
          },
          tx
        )
        backfillKeys.add(key)
        seeded = true
      }

      if (restorableRows.length === 0) {
        await this.store.appendHistory(tx, {
          orgId,
          quoteId,
          type: "checkpoint",
          actorUserId: null,
          payload: { seeded: true },
          before: detail,
          after: detail,
        })
        seeded = true
      }

      if (seeded) {
        rows = (await this.store.history.list(historyQuery, tx)).map(
          quoteHistoryFromEntity
        )
      }

      const currentJson = detailToSnapshot(detail)
      return rows.map((row) => ({
        ...row,
        canRestore: entityHistoryCanRestore(currentJson, rows, row.id),
      }))
    })
  }

  async getHistoryAt(
    orgId: string,
    quoteId: string,
    historyId: string
  ): Promise<QuoteDetail> {
    return this.store.db.transaction(async (tx) => {
      const current = await this.store.assembleDetailForTx(tx, orgId, quoteId)
      if (!current) throw new QuoteNotFoundError()

      const historyQuery = {
        orgId,
        entityType: QUOTE_ENTITY_TYPE,
        entityId: quoteId,
      }
      const historyRow = await this.store.history.get(
        { ...historyQuery, id: historyId },
        tx
      )
      if (!historyRow) throw new QuoteNotFoundError()

      const historyRows = await this.store.history.list(historyQuery, tx)
      const rebuilt = rebuildEntityAt(
        detailToSnapshot(current),
        historyRows,
        historyId
      )
      const snapshot = snapshotToQuoteDetail(rebuilt)
      if (!snapshot) {
        throw new QuoteInvalidTransitionError("history", "preview")
      }
      return snapshot
    })
  }

  async restoreHistory(input: RestoreHistoryInput): Promise<QuoteDetail> {
    return this.store.db.transaction(async (tx) => {
      const historyQuery = {
        orgId: input.orgId,
        entityType: QUOTE_ENTITY_TYPE,
        entityId: input.quoteId,
      }
      const historyRow = await this.store.history.get(
        { ...historyQuery, id: input.historyId },
        tx
      )
      if (!historyRow) throw new QuoteNotFoundError()

      const current = await this.store.assembleDetailForTx(
        tx,
        input.orgId,
        input.quoteId
      )
      if (!current) throw new QuoteNotFoundError()

      const historyRows = await this.store.history.list(historyQuery, tx)

      const rebuilt = rebuildEntityAt(
        detailToSnapshot(current),
        historyRows,
        input.historyId
      )
      const snapshot = snapshotToQuoteDetail(rebuilt)
      if (!snapshot) {
        throw new QuoteInvalidTransitionError("history", "restore")
      }

      if (input.mode === "replace") {
        if (!quoteStatusCapabilities(current.quote.status).editable) {
          throw new QuoteNotEditableError(current.quote.status)
        }

        await this.store.writeSnapshotContent(tx, input.quoteId, snapshot)
        const meta = snapshotMeta(snapshot)
        await tx
          .update(quoteRecords)
          .set({
            status: meta.status,
            ownerUserId: meta.ownerUserId,
            pricingTierId: meta.pricingTierId,
            pricingTierNameSnapshot: meta.pricingTierNameSnapshot,
            outcomeReason: snapshot.quote.outcomeReason ?? null,
            sentAt: parseOptionalDate(snapshot.quote.sentAt),
            wonAt: parseOptionalDate(snapshot.quote.wonAt),
            lostAt: parseOptionalDate(snapshot.quote.lostAt),
            expiredAt: parseOptionalDate(snapshot.quote.expiredAt),
            version: sql`${quoteRecords.version} + 1`,
            updatedAt: new Date(),
          })
          .where(eq(quoteRecords.id, input.quoteId))

        const detail = await this.store.assembleDetailForTx(
          tx,
          input.orgId,
          input.quoteId
        )
        if (!detail) throw new Error("quote missing after restore")

        await appendEvent(tx, {
          orgId: input.orgId,
          quoteId: input.quoteId,
          type: "restored",
          actorUserId: input.actorUserId,
          payload: {
            historyId: historyRow.id,
            mode: "replace",
            sourceType: historyRow.action,
          },
        })
        await this.store.appendHistory(tx, {
          orgId: input.orgId,
          quoteId: input.quoteId,
          type: "restored",
          actorUserId: input.actorUserId,
          payload: {
            historyId: historyRow.id,
            mode: "replace",
            sourceType: historyRow.action,
          },
          before: current,
          after: detail,
        })
        return detail
      }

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
          source: snapshot.rfq.source ?? "manual",
          subject: snapshot.rfq.subject,
          customerCompanyId: snapshot.quote.customerCompanyId,
          customerNameSnapshot: snapshot.quote.customerNameSnapshot,
          customerEmailSnapshot: snapshot.quote.customerEmailSnapshot,
          createdByUserId: input.actorUserId,
        })
        .returning()
      if (!rfqRow) throw new Error("failed to create rfq")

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
            displayCurrency: snapshot.quote.displayCurrency,
            details: quoteDetailsFromHeader({
              incoterm: snapshot.quote.incoterm,
              commodity: snapshot.quote.commodity,
            }),
            customerCompanyId: snapshot.quote.customerCompanyId,
            customerNameSnapshot: snapshot.quote.customerNameSnapshot,
            customerEmailSnapshot: snapshot.quote.customerEmailSnapshot,
            customerCompanyType: snapshot.quote.customerCompanyType,
            labels: snapshot.quote.labels ?? [],
            ownerUserId: input.actorUserId,
            validFrom: snapshot.quote.validFrom
              ? new Date(snapshot.quote.validFrom as Date | string)
              : null,
            validTo: snapshot.quote.validTo
              ? new Date(snapshot.quote.validTo as Date | string)
              : null,
            totalSellAmount: snapshot.quote.totalSellAmount,
            ...fxColumns(snapshot.quote.fxRates),
            totalBuyAmount: snapshot.quote.totalBuyAmount,
            totalsAsOfVersion: 1,
            pricingTierId: snapshot.quote.pricingTierId,
            pricingTierNameSnapshot: snapshot.quote.pricingTierNameSnapshot,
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
        .set({ currentQuoteId: quoteRow.id, updatedAt: new Date() })
        .where(eq(rfqs.id, rfqRow.id))

      await this.store.writeSnapshotContent(tx, quoteRow.id, snapshot)

      const detail = await this.store.assembleDetailForTx(
        tx,
        input.orgId,
        quoteRow.id
      )
      if (!detail) throw new Error("quote missing after copy restore")

      await appendEvent(tx, {
        orgId: input.orgId,
        quoteId: quoteRow.id,
        type: "restored",
        actorUserId: input.actorUserId,
        payload: {
          historyId: historyRow.id,
          mode: "copy",
          sourceQuoteId: input.quoteId,
          sourceType: historyRow.action,
        },
      })
      await this.store.appendHistory(tx, {
        orgId: input.orgId,
        quoteId: quoteRow.id,
        type: "restored",
        actorUserId: input.actorUserId,
        payload: {
          historyId: historyRow.id,
          mode: "copy",
          sourceQuoteId: input.quoteId,
          sourceType: historyRow.action,
        },
        before: null,
        after: detail,
      })
      await appendEvent(tx, {
        orgId: input.orgId,
        quoteId: input.quoteId,
        type: "restored",
        actorUserId: input.actorUserId,
        payload: {
          historyId: historyRow.id,
          mode: "copy",
          restoredQuoteId: quoteRow.id,
          sourceType: historyRow.action,
        },
      })
      return detail
    })
  }
}
