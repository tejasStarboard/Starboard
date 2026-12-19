import type { Db } from "@workspace/db"
import {
  bookingAmendments,
  bookingRecords,
} from "@workspace/db/schema/bookings"
import { quoteRecords, rfqs } from "@workspace/db/schema/quotes"
import type { JsonObject } from "@workspace/module-kit"
import { and, desc, eq } from "drizzle-orm"

export class BookingDao {
  constructor(private readonly db: Db) {}

  listWonQuotes(orgId: string) {
    return this.db
      .select({
        id: quoteRecords.id,
        quoteNumber: quoteRecords.quoteNumber,
        shortId: quoteRecords.shortId,
        status: quoteRecords.status,
        customerNameSnapshot: quoteRecords.customerNameSnapshot,
        details: quoteRecords.details,
        rfqNumber: rfqs.rfqNumber,
      })
      .from(quoteRecords)
      .innerJoin(rfqs, eq(quoteRecords.rfqId, rfqs.id))
      .where(and(eq(quoteRecords.orgId, orgId), eq(quoteRecords.status, "won")))
      .orderBy(desc(quoteRecords.updatedAt))
  }

  getQuote(orgId: string, quoteId: string) {
    return this.db
      .select()
      .from(quoteRecords)
      .where(and(eq(quoteRecords.orgId, orgId), eq(quoteRecords.id, quoteId)))
      .limit(1)
      .then((rows) => rows[0] ?? null)
  }

  listBookings(orgId: string) {
    return this.db
      .select()
      .from(bookingRecords)
      .where(eq(bookingRecords.orgId, orgId))
      .orderBy(desc(bookingRecords.updatedAt))
  }

  getBooking(orgId: string, id: string) {
    return this.db
      .select()
      .from(bookingRecords)
      .where(and(eq(bookingRecords.orgId, orgId), eq(bookingRecords.id, id)))
      .limit(1)
      .then((rows) => rows[0] ?? null)
  }

  listAmendments(bookingId: string) {
    return this.db
      .select()
      .from(bookingAmendments)
      .where(eq(bookingAmendments.bookingId, bookingId))
      .orderBy(desc(bookingAmendments.revision))
  }

  async insertBooking(input: {
    orgId: string
    quoteId: string
    mode: string
    carrierSlug: string
    form: JsonObject
  }) {
    const [row] = await this.db
      .insert(bookingRecords)
      .values({ ...input, status: "requested" })
      .returning()
    if (!row) throw new Error("failed to create booking")
    return row
  }

  async updateBooking(
    orgId: string,
    id: string,
    patch: {
      status?: string
      form?: JsonObject
      carrierSlug?: string
      mode?: string
    }
  ) {
    const [row] = await this.db
      .update(bookingRecords)
      .set({ ...patch, updatedAt: new Date() })
      .where(and(eq(bookingRecords.orgId, orgId), eq(bookingRecords.id, id)))
      .returning()
    return row ?? null
  }

  async deleteBooking(orgId: string, id: string) {
    const deleted = await this.db
      .delete(bookingRecords)
      .where(and(eq(bookingRecords.orgId, orgId), eq(bookingRecords.id, id)))
      .returning({ id: bookingRecords.id })
    return deleted.length > 0
  }

  async insertAmendment(input: {
    bookingId: string
    revision: number
    status: string
    form: JsonObject
    reason: string | null
    createdByUserId: string | null
  }) {
    const [row] = await this.db
      .insert(bookingAmendments)
      .values(input)
      .returning()
    if (!row) throw new Error("failed to write amendment")
    return row
  }
}
