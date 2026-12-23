import {
  defaultQuoteValidityPeriod,
  formatDocumentNumber,
  quoteStatusCapabilities,
} from "@workspace/quotes"
import {
  orgCounters,
  quoteRecords,
  rfqs,
  type QuoteRecordRow,
} from "@workspace/db/schema/quotes"
import { eq, sql } from "drizzle-orm"

import { copyQuoteTree } from "./quote-content"
import { quoteDetailsFromHeader } from "./quote-details-write"
import { fxColumns } from "./quote-fx-columns"
import type { QuoteStore } from "./quote-store"
import { allocateShortId, appendEvent, isUniqueViolation } from "./quote-tx"
import { QuoteInvalidTransitionError, QuoteNotFoundError } from "./quote.errors"
import type { QuoteDetail, ReviseQuoteInput } from "./quote.types"

export class QuoteReviseDao {
  constructor(private readonly store: QuoteStore) {}

  async revise(input: ReviseQuoteInput): Promise<QuoteDetail> {
    return this.store.db.transaction(async (tx) => {
      const source = await this.store.assembleDetailForTx(
        tx,
        input.orgId,
        input.quoteId
      )
      if (!source) throw new QuoteNotFoundError()

      if (!quoteStatusCapabilities(source.quote.status).revisable) {
        throw new QuoteInvalidTransitionError(source.quote.status, "draft")
      }

      const [counters] = await tx
        .insert(orgCounters)
        .values({
          orgId: input.orgId,
          nextRfqSeq: 1,
          nextQuoteSeq: 2,
        })
        .onConflictDoUpdate({
          target: orgCounters.orgId,
          set: {
            nextQuoteSeq: sql`${orgCounters.nextQuoteSeq} + 1`,
            updatedAt: new Date(),
          },
        })
        .returning({ nextQuoteSeq: orgCounters.nextQuoteSeq })

      const quoteSeq = (counters?.nextQuoteSeq ?? 2) - 1
      const quoteNumber = formatDocumentNumber("Q", quoteSeq)
      const shortId = await allocateShortId(tx, input.orgId)
      const { validFrom, validTo } = defaultQuoteValidityPeriod()

      let quoteRow: QuoteRecordRow | undefined
      try {
        ;[quoteRow] = await tx
          .insert(quoteRecords)
          .values({
            orgId: input.orgId,
            rfqId: source.quote.rfqId,
            quoteNumber,
            shortId,
            status: "draft",
            version: 1,
            displayCurrency: source.quote.displayCurrency,
            details: quoteDetailsFromHeader({
              incoterm: source.quote.incoterm,
              commodity: source.quote.commodity,
            }),
            customerCompanyId: source.quote.customerCompanyId,
            customerNameSnapshot: source.quote.customerNameSnapshot,
            customerEmailSnapshot: source.quote.customerEmailSnapshot,
            customerCompanyType: source.quote.customerCompanyType,
            labels: source.quote.labels ?? [],
            pricingTierId: source.quote.pricingTierId,
            pricingTierNameSnapshot: source.quote.pricingTierNameSnapshot,
            ownerUserId: input.actorUserId,
            supersedesQuoteId: source.quote.id,
            validFrom,
            validTo,
            totalSellAmount: source.quote.totalSellAmount,
            ...fxColumns(source.quote.fxRates),
            totalBuyAmount: source.quote.totalBuyAmount,
            totalsAsOfVersion: 1,
          })
          .returning()
      } catch (err) {
        if (isUniqueViolation(err)) {
          throw new Error("failed to create revision: short_id collision")
        }
        throw err
      }

      if (!quoteRow) throw new Error("failed to create revision")

      await tx
        .update(rfqs)
        .set({
          currentQuoteId: quoteRow.id,
          updatedAt: new Date(),
        })
        .where(eq(rfqs.id, source.quote.rfqId))

      await copyQuoteTree(tx, quoteRow.id, source)

      await appendEvent(tx, {
        orgId: input.orgId,
        quoteId: quoteRow.id,
        type: "revised",
        actorUserId: input.actorUserId,
        payload: {
          supersedesQuoteId: source.quote.id,
          sourceQuoteNumber: source.quote.quoteNumber,
        },
      })
      await appendEvent(tx, {
        orgId: input.orgId,
        quoteId: source.quote.id,
        type: "revised",
        actorUserId: input.actorUserId,
        payload: {
          revisionQuoteId: quoteRow.id,
          revisionQuoteNumber: quoteNumber,
        },
      })

      const [rfqRow] = await tx
        .select()
        .from(rfqs)
        .where(eq(rfqs.id, source.quote.rfqId))
        .limit(1)
      if (!rfqRow) throw new Error("rfq missing after revise")
      const detail = await this.store.assembleDetailTx(tx, quoteRow, rfqRow)
      await this.store.appendHistory(tx, {
        orgId: input.orgId,
        quoteId: quoteRow.id,
        type: "revised",
        actorUserId: input.actorUserId,
        payload: {
          supersedesQuoteId: source.quote.id,
          sourceQuoteNumber: source.quote.quoteNumber,
        },
        before: null,
        after: detail,
      })
      const sourceDetail = await this.store.assembleDetailForTx(
        tx,
        input.orgId,
        source.quote.id
      )
      if (sourceDetail) {
        await this.store.appendHistory(tx, {
          orgId: input.orgId,
          quoteId: source.quote.id,
          type: "revised",
          actorUserId: input.actorUserId,
          payload: {
            revisionQuoteId: quoteRow.id,
            revisionQuoteNumber: quoteNumber,
          },
          before: source,
          after: sourceDetail,
        })
      }
      return detail
    })
  }
}
