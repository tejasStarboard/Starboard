import { quoteRecords, quoteSends } from "@workspace/db/schema/quotes"
import { and, desc, eq } from "drizzle-orm"

import type { QuoteStore } from "./quote-store"
import { QuoteInvalidTransitionError, QuoteNotFoundError } from "./quote.errors"

/** Quote send PDF helpers that previously lived next to booking rows. */
export class QuoteBookingDao {
  constructor(private readonly store: QuoteStore) {}

  async getLatestQuoteSend(
    orgId: string,
    quoteId: string
  ): Promise<{ id: string; pdfStorageKey: string | null } | null> {
    const [existing] = await this.store.db
      .select({ id: quoteRecords.id })
      .from(quoteRecords)
      .where(and(eq(quoteRecords.id, quoteId), eq(quoteRecords.orgId, orgId)))
      .limit(1)
    if (!existing) throw new QuoteNotFoundError()

    const [latest] = await this.store.db
      .select({
        id: quoteSends.id,
        pdfStorageKey: quoteSends.pdfStorageKey,
      })
      .from(quoteSends)
      .where(eq(quoteSends.quoteId, quoteId))
      .orderBy(desc(quoteSends.sentAt))
      .limit(1)

    return latest ?? null
  }

  async setPdfStorageKey(input: {
    orgId: string
    quoteId: string
    quoteSendId: string
    storageKey: string
  }): Promise<{ quoteSendId: string }> {
    const [existing] = await this.store.db
      .select({ id: quoteRecords.id })
      .from(quoteRecords)
      .where(
        and(
          eq(quoteRecords.id, input.quoteId),
          eq(quoteRecords.orgId, input.orgId)
        )
      )
      .limit(1)
    if (!existing) throw new QuoteNotFoundError()

    const [updated] = await this.store.db
      .update(quoteSends)
      .set({ pdfStorageKey: input.storageKey })
      .where(
        and(
          eq(quoteSends.id, input.quoteSendId),
          eq(quoteSends.quoteId, input.quoteId)
        )
      )
      .returning({ id: quoteSends.id })

    if (!updated) {
      throw new QuoteInvalidTransitionError("draft", "sent")
    }

    return { quoteSendId: updated.id }
  }
}
