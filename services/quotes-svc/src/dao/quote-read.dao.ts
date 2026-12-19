import {
  quoteEvents,
  quoteRecords,
  rfqs,
  type QuoteEventRow,
} from "@workspace/db/schema/quotes"
import { and, desc, eq } from "drizzle-orm"

import { QuoteNotFoundError } from "./quote.errors"
import type { QuoteStore } from "./quote-store"
import type { QuoteDetail, QuoteEventRecord } from "./quote.types"

function mapEvent(row: QuoteEventRow): QuoteEventRecord {
  return {
    id: row.id,
    orgId: row.orgId,
    quoteId: row.quoteId,
    type: row.type,
    actorUserId: row.actorUserId,
    payload: (row.payload as Record<string, unknown> | null) ?? null,
    createdAt: row.createdAt,
  }
}

export class QuoteReadDao {
  constructor(private readonly store: QuoteStore) {}

  async getDetail(orgId: string, quoteId: string): Promise<QuoteDetail | null> {
    const [quoteRow] = await this.store.db
      .select()
      .from(quoteRecords)
      .where(and(eq(quoteRecords.id, quoteId), eq(quoteRecords.orgId, orgId)))
      .limit(1)
    if (!quoteRow) return null

    const [rfqRow] = await this.store.db
      .select()
      .from(rfqs)
      .where(eq(rfqs.id, quoteRow.rfqId))
      .limit(1)
    if (!rfqRow) return null

    return this.store.assembleDetailTx(this.store.db, quoteRow, rfqRow)
  }

  async listEvents(
    orgId: string,
    quoteId: string
  ): Promise<QuoteEventRecord[]> {
    const quote = await this.store.db
      .select({ id: quoteRecords.id })
      .from(quoteRecords)
      .where(and(eq(quoteRecords.id, quoteId), eq(quoteRecords.orgId, orgId)))
      .limit(1)
    if (!quote[0]) throw new QuoteNotFoundError()

    const rows = await this.store.db
      .select()
      .from(quoteEvents)
      .where(eq(quoteEvents.quoteId, quoteId))
      .orderBy(desc(quoteEvents.createdAt))

    return rows.map(mapEvent)
  }
}
