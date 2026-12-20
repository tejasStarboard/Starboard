import type { Db } from "@workspace/db"
import { user } from "@workspace/db/auth-schema"
import {
  bookingAmendments,
  bookingRecords,
} from "@workspace/db/schema/bookings"
import { quoteRecords, rfqs } from "@workspace/db/schema/quotes"
import type { JsonObject } from "@workspace/module-kit"
import { and, count, desc, eq, ilike, sql } from "drizzle-orm"

export type CustomerSearchInput = {
  q?: string
  limit?: number
}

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

  async searchCustomers(
    orgId: string,
    input: CustomerSearchInput = {}
  ): Promise<string[]> {
    const q = input.q?.trim() ?? ""
    const limit = q
      ? Math.min(Math.max(input.limit ?? 20, 1), 50)
      : Math.min(Math.max(input.limit ?? 5, 1), 5)

    const conditions = [
      eq(bookingRecords.orgId, orgId),
      sql`trim(${quoteRecords.customerNameSnapshot}) <> ''`,
    ]
    if (q) {
      conditions.push(ilike(quoteRecords.customerNameSnapshot, `%${q}%`))
    }

    const rows = await this.db
      .select({
        name: sql<string>`min(trim(${quoteRecords.customerNameSnapshot}))`,
        bookingCount: count(),
        lastUsed: sql<Date>`max(${bookingRecords.updatedAt})`,
      })
      .from(bookingRecords)
      .innerJoin(quoteRecords, eq(bookingRecords.quoteId, quoteRecords.id))
      .where(and(...conditions))
      .groupBy(sql`lower(trim(${quoteRecords.customerNameSnapshot}))`)
      .orderBy(desc(count()), desc(sql`max(${bookingRecords.updatedAt})`))
      .limit(limit)

    return rows
      .map((row) => row.name?.trim())
      .filter((name): name is string => Boolean(name))
  }

  listBookings(orgId: string) {
    return this.db
      .select({
        id: bookingRecords.id,
        orgId: bookingRecords.orgId,
        quoteId: bookingRecords.quoteId,
        packId: bookingRecords.packId,
        status: bookingRecords.status,
        details: bookingRecords.details,
        createdAt: bookingRecords.createdAt,
        updatedAt: bookingRecords.updatedAt,
        quoteNumber: quoteRecords.quoteNumber,
        quoteShortId: quoteRecords.shortId,
        customerNameSnapshot: quoteRecords.customerNameSnapshot,
        ownerUserId: quoteRecords.ownerUserId,
        ownerName: user.name,
      })
      .from(bookingRecords)
      .innerJoin(quoteRecords, eq(bookingRecords.quoteId, quoteRecords.id))
      .leftJoin(user, eq(quoteRecords.ownerUserId, user.id))
      .where(eq(bookingRecords.orgId, orgId))
      .orderBy(desc(bookingRecords.updatedAt))
  }

  getBooking(orgId: string, id: string) {
    return this.db
      .select({
        id: bookingRecords.id,
        orgId: bookingRecords.orgId,
        quoteId: bookingRecords.quoteId,
        packId: bookingRecords.packId,
        status: bookingRecords.status,
        details: bookingRecords.details,
        createdAt: bookingRecords.createdAt,
        updatedAt: bookingRecords.updatedAt,
        quoteNumber: quoteRecords.quoteNumber,
        quoteShortId: quoteRecords.shortId,
        customerNameSnapshot: quoteRecords.customerNameSnapshot,
        ownerUserId: quoteRecords.ownerUserId,
        ownerName: user.name,
        quoteDetails: quoteRecords.details,
        quoteValidFrom: quoteRecords.validFrom,
        quoteValidTo: quoteRecords.validTo,
        quoteDisplayCurrency: quoteRecords.displayCurrency,
      })
      .from(bookingRecords)
      .innerJoin(quoteRecords, eq(bookingRecords.quoteId, quoteRecords.id))
      .leftJoin(user, eq(quoteRecords.ownerUserId, user.id))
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
    packId: string
    details: JsonObject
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
      details?: JsonObject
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
    details: JsonObject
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
