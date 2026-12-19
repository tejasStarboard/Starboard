import { quoteStatusCapabilities } from "@workspace/quotes"
import {
  bookingRequestLines,
  bookingRequests,
  chargeLines,
  quoteRecords,
  quoteSends,
  type BookingRequestLineRow,
  type BookingRequestRow,
} from "@workspace/db/schema/quotes"
import { and, desc, eq } from "drizzle-orm"

import type { QuoteStore } from "./quote-store"
import { appendEvent } from "./quote-tx"
import {
  QuoteInvalidTransitionError,
  QuoteNotFoundError,
} from "./quote.errors"
import type {
  BookingRequestRecord,
  CreateBookingRequestInput,
} from "./quote.types"

function mapBooking(
  booking: BookingRequestRow,
  lines: BookingRequestLineRow[]
): BookingRequestRecord {
  return {
    id: booking.id,
    orgId: booking.orgId,
    quoteId: booking.quoteId,
    quoteSendId: booking.quoteSendId,
    channel: booking.channel,
    status: booking.status,
    notes: booking.notes,
    createdByUserId: booking.createdByUserId,
    createdAt: booking.createdAt,
    updatedAt: booking.updatedAt,
    lines: lines.map((row) => ({
      id: row.id,
      bookingRequestId: row.bookingRequestId,
      chargeLineId: row.chargeLineId,
      nameSnapshot: row.nameSnapshot,
      sellAmountSnapshot: row.sellAmountSnapshot,
      currencySnapshot: row.currencySnapshot,
    })),
  }
}

export class QuoteBookingDao {
  constructor(private readonly store: QuoteStore) {}

  async createBookingRequest(
    input: CreateBookingRequestInput
  ): Promise<BookingRequestRecord> {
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

      if (!quoteStatusCapabilities(existing.status).canCreateBooking) {
        throw new QuoteInvalidTransitionError(existing.status, "booking")
      }

      const before = await this.store.assembleDetailForTx(
        tx,
        input.orgId,
        input.quoteId
      )
      if (!before) throw new QuoteNotFoundError()

      const [latestSend] = await tx
        .select()
        .from(quoteSends)
        .where(eq(quoteSends.quoteId, existing.id))
        .orderBy(desc(quoteSends.sentAt))
        .limit(1)

      const [booking] = await tx
        .insert(bookingRequests)
        .values({
          orgId: input.orgId,
          quoteId: existing.id,
          quoteSendId: latestSend?.id ?? null,
          channel: input.channel,
          status: "draft",
          notes: input.notes ?? null,
          createdByUserId: input.actorUserId,
        })
        .returning()
      if (!booking) throw new Error("failed to create booking request")

      const wantedIds = input.chargeLineIds ?? []
      const lineRows = await tx
        .select()
        .from(chargeLines)
        .where(eq(chargeLines.quoteId, existing.id))

      const selected =
        wantedIds.length === 0
          ? lineRows.filter((l) => l.includedInTotal)
          : lineRows.filter((l) => wantedIds.includes(l.id))

      const insertedLines = []
      for (const line of selected) {
        const [row] = await tx
          .insert(bookingRequestLines)
          .values({
            bookingRequestId: booking.id,
            chargeLineId: line.id,
            nameSnapshot: line.name,
            sellAmountSnapshot: line.sellAmount,
            currencySnapshot: line.currency,
          })
          .returning()
        if (row) insertedLines.push(row)
      }

      await appendEvent(tx, {
        orgId: input.orgId,
        quoteId: existing.id,
        type: "booking_requested",
        actorUserId: input.actorUserId,
        payload: {
          bookingRequestId: booking.id,
          channel: input.channel,
          lineCount: insertedLines.length,
        },
      })

      const bookingDetail = await this.store.assembleDetailForTx(
        tx,
        input.orgId,
        existing.id
      )
      if (bookingDetail) {
        await this.store.appendHistory(tx, {
          orgId: input.orgId,
          quoteId: existing.id,
          type: "booking_requested",
          actorUserId: input.actorUserId,
          payload: {
            bookingRequestId: booking.id,
            channel: input.channel,
            lineCount: insertedLines.length,
          },
          before,
          after: bookingDetail,
        })
      }

      return mapBooking(booking, insertedLines)
    })
  }

  async listBookingRequests(
    orgId: string,
    quoteId: string
  ): Promise<BookingRequestRecord[]> {
    const [existing] = await this.store.db
      .select({ id: quoteRecords.id })
      .from(quoteRecords)
      .where(and(eq(quoteRecords.id, quoteId), eq(quoteRecords.orgId, orgId)))
      .limit(1)
    if (!existing) throw new QuoteNotFoundError()

    const bookings = await this.store.db
      .select()
      .from(bookingRequests)
      .where(eq(bookingRequests.quoteId, quoteId))
      .orderBy(desc(bookingRequests.createdAt))

    const result: BookingRequestRecord[] = []
    for (const booking of bookings) {
      const lines = await this.store.db
        .select()
        .from(bookingRequestLines)
        .where(eq(bookingRequestLines.bookingRequestId, booking.id))
      result.push(mapBooking(booking, lines))
    }
    return result
  }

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
