import type { Db } from "@workspace/db"
import {
  chargeLines,
  orgCounters,
  quoteEvents,
  quoteRecords,
  rfqs,
} from "@workspace/db/schema/quotes"
import {
  defaultQuoteValidityPeriod,
  emptyPathologyQuoteDetails,
  formatDocumentNumber,
  generateQuoteShortId,
  parseNumeric,
  sumChargeLines,
  toNumericString,
} from "@pathology-lab/quotes"
import { and, desc, eq, sql } from "drizzle-orm"

import { asJson, mapDetail } from "./quote-map"
import type {
  CreateDraftInput,
  PathologyQuoteDetail,
  PathologyQuoteListItem,
  SaveDraftInput,
} from "./quote.types"

export class QuoteNotFoundError extends Error {
  constructor() {
    super("Quote not found")
    this.name = "QuoteNotFoundError"
  }
}

export class QuoteDao {
  constructor(private readonly db: Db) {}

  async listByOrg(orgId: string): Promise<PathologyQuoteListItem[]> {
    const rows = await this.db
      .select({
        id: quoteRecords.id,
        quoteNumber: quoteRecords.quoteNumber,
        shortId: quoteRecords.shortId,
        status: quoteRecords.status,
        customerNameSnapshot: quoteRecords.customerNameSnapshot,
        totalSellAmount: quoteRecords.totalSellAmount,
        displayCurrency: quoteRecords.displayCurrency,
        updatedAt: quoteRecords.updatedAt,
      })
      .from(quoteRecords)
      .where(eq(quoteRecords.orgId, orgId))
      .orderBy(desc(quoteRecords.updatedAt))
      .limit(50)

    return rows.map((row) => ({
      ...row,
      updatedAt: row.updatedAt.toISOString(),
    }))
  }

  async getDetail(
    orgId: string,
    quoteId: string
  ): Promise<PathologyQuoteDetail> {
    const [quote] = await this.db
      .select()
      .from(quoteRecords)
      .where(and(eq(quoteRecords.orgId, orgId), eq(quoteRecords.id, quoteId)))
      .limit(1)
    if (!quote) throw new QuoteNotFoundError()

    const [rfq] = await this.db
      .select()
      .from(rfqs)
      .where(eq(rfqs.id, quote.rfqId))
      .limit(1)
    if (!rfq) throw new QuoteNotFoundError()

    const lines = await this.db
      .select()
      .from(chargeLines)
      .where(eq(chargeLines.quoteId, quote.id))

    return mapDetail(quote, rfq, lines)
  }

  async createDraft(input: CreateDraftInput): Promise<PathologyQuoteDetail> {
    return this.db.transaction(async (tx) => {
      const [counters] = await tx
        .insert(orgCounters)
        .values({ orgId: input.orgId, nextRfqSeq: 2, nextQuoteSeq: 2 })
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
      const shortId = await allocateShortId(tx, input.orgId)
      const { validFrom, validTo } = defaultQuoteValidityPeriod()
      const details = emptyPathologyQuoteDetails()

      const [rfqRow] = await tx
        .insert(rfqs)
        .values({
          orgId: input.orgId,
          rfqNumber: formatDocumentNumber("RFQ", rfqSeq),
          source: "manual",
          customerNameSnapshot: input.customerNameSnapshot ?? null,
          createdByUserId: input.userId,
        })
        .returning()
      if (!rfqRow) throw new Error("failed to create rfq")

      const [quoteRow] = await tx
        .insert(quoteRecords)
        .values({
          orgId: input.orgId,
          rfqId: rfqRow.id,
          quoteNumber: formatDocumentNumber("Q", quoteSeq),
          shortId,
          status: "draft",
          displayCurrency: "USD",
          details: asJson(details),
          customerNameSnapshot: input.customerNameSnapshot ?? null,
          ownerUserId: input.userId,
          validFrom,
          validTo,
          totalSellAmount: "0.0000",
          totalBuyAmount: "0.0000",
          totalsAsOfVersion: 1,
        })
        .returning()
      if (!quoteRow) throw new Error("failed to create quote")

      await tx
        .update(rfqs)
        .set({ currentQuoteId: quoteRow.id, updatedAt: new Date() })
        .where(eq(rfqs.id, rfqRow.id))

      await tx.insert(quoteEvents).values({
        orgId: input.orgId,
        quoteId: quoteRow.id,
        type: "created",
        actorUserId: input.userId,
        payload: { quoteNumber: quoteRow.quoteNumber },
      })

      return mapDetail(quoteRow, { ...rfqRow, currentQuoteId: quoteRow.id }, [])
    })
  }

  async saveDraft(input: SaveDraftInput): Promise<PathologyQuoteDetail> {
    return this.db.transaction(async (tx) => {
      const [existing] = await tx
        .select()
        .from(quoteRecords)
        .where(
          and(
            eq(quoteRecords.orgId, input.orgId),
            eq(quoteRecords.id, input.quoteId)
          )
        )
        .limit(1)
      if (!existing) throw new QuoteNotFoundError()

      const totals = sumChargeLines(
        input.chargeLines.map((line) => ({
          buyAmount: parseNumeric(line.buyAmount),
          sellAmount: parseNumeric(line.sellAmount),
          includedInTotal: true,
        }))
      )

      const [quoteRow] = await tx
        .update(quoteRecords)
        .set({
          customerNameSnapshot: input.customerNameSnapshot,
          customerEmailSnapshot: input.customerEmailSnapshot,
          displayCurrency: input.displayCurrency,
          validTo: input.validTo ? new Date(input.validTo) : existing.validTo,
          details: asJson(input.details),
          totalSellAmount: toNumericString(totals.sell),
          totalBuyAmount: toNumericString(totals.buy),
          totalsAsOfVersion: existing.version,
          version: existing.version + 1,
          updatedAt: new Date(),
        })
        .where(eq(quoteRecords.id, existing.id))
        .returning()
      if (!quoteRow) throw new QuoteNotFoundError()

      await tx
        .update(rfqs)
        .set({
          customerNameSnapshot: input.customerNameSnapshot,
          customerEmailSnapshot: input.customerEmailSnapshot,
          updatedAt: new Date(),
        })
        .where(eq(rfqs.id, existing.rfqId))

      await tx.delete(chargeLines).where(eq(chargeLines.quoteId, existing.id))
      if (input.chargeLines.length > 0) {
        await tx.insert(chargeLines).values(
          input.chargeLines.map((line, index) => ({
            quoteId: existing.id,
            sortOrder: index,
            code: line.code,
            name: line.name,
            kind: line.kind,
            currency: input.displayCurrency,
            buyAmount:
              line.buyAmount == null
                ? null
                : toNumericString(parseNumeric(line.buyAmount)),
            sellAmount:
              line.sellAmount == null
                ? null
                : toNumericString(parseNumeric(line.sellAmount)),
            includedInTotal: true,
            details: asJson(line.details),
          }))
        )
      }

      await tx.insert(quoteEvents).values({
        orgId: input.orgId,
        quoteId: existing.id,
        type: "saved",
        actorUserId: input.actorUserId,
        payload: { lineCount: input.chargeLines.length },
      })

      const [rfq] = await tx
        .select()
        .from(rfqs)
        .where(eq(rfqs.id, existing.rfqId))
        .limit(1)
      if (!rfq) throw new QuoteNotFoundError()
      const lines = await tx
        .select()
        .from(chargeLines)
        .where(eq(chargeLines.quoteId, existing.id))
      return mapDetail(quoteRow, rfq, lines)
    })
  }
}

async function allocateShortId(
  tx: Pick<Db, "select">,
  orgId: string
): Promise<string> {
  for (let attempt = 0; attempt < 16; attempt++) {
    const shortId = generateQuoteShortId()
    const [existing] = await tx
      .select({ id: quoteRecords.id })
      .from(quoteRecords)
      .where(
        and(eq(quoteRecords.orgId, orgId), eq(quoteRecords.shortId, shortId))
      )
      .limit(1)
    if (!existing) return shortId
  }
  throw new Error("failed to allocate quote short_id")
}
