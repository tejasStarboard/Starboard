import {
  BookingAmendment,
  canAmendBooking,
  canCancelBooking,
  canConfirmBooking,
  createCarrierForm,
  isBookingStatus,
  type BookingFormSnapshot,
  type BookingRow,
  type BookingStatus,
} from "@workspace/bookings"
import type { JsonObject } from "@workspace/module-kit"
import { isFreightLaneMode } from "@workspace/quotes"

import type { BookingDao } from "./dao/booking.dao"

export class BookingServiceError extends Error {
  constructor(
    readonly code: "not_found" | "invalid",
    message: string
  ) {
    super(message)
    this.name = "BookingServiceError"
  }
}

function asForm(value: unknown): BookingFormSnapshot {
  const row = (value ?? {}) as Partial<BookingFormSnapshot>
  return {
    containerTypes: Array.isArray(row.containerTypes) ? row.containerTypes : [],
    weight: row.weight ?? null,
    qty: typeof row.qty === "number" ? row.qty : null,
    extras: row.extras ?? {},
  }
}

function asJson(form: BookingFormSnapshot): JsonObject {
  return JSON.parse(JSON.stringify(form)) as JsonObject
}

function mapBooking(row: {
  id: string
  orgId: string
  quoteId: string
  mode: string
  carrierSlug: string
  status: string
  form: unknown
  createdAt: Date
  updatedAt: Date
}): BookingRow {
  if (!isFreightLaneMode(row.mode)) {
    throw new BookingServiceError("invalid", "Unknown booking mode")
  }
  if (!isBookingStatus(row.status)) {
    throw new BookingServiceError("invalid", "Unknown booking status")
  }
  return {
    id: row.id,
    orgId: row.orgId,
    quoteId: row.quoteId,
    mode: row.mode,
    carrierSlug: row.carrierSlug,
    status: row.status,
    form: asForm(row.form),
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  }
}

export class BookingService {
  constructor(private readonly dao: BookingDao) {}

  listWonQuotes(orgId: string) {
    return this.dao.listWonQuotes(orgId)
  }

  async list(orgId: string) {
    const rows = await this.dao.listBookings(orgId)
    return rows.map(mapBooking)
  }

  async get(orgId: string, id: string) {
    const row = await this.dao.getBooking(orgId, id)
    if (!row) throw new BookingServiceError("not_found", "Booking not found")
    const amendments = await this.dao.listAmendments(id)
    return {
      booking: mapBooking(row),
      amendments: amendments.map(
        (item) =>
          new BookingAmendment({
            id: item.id,
            bookingId: item.bookingId,
            revision: item.revision,
            status: item.status as BookingStatus,
            form: asForm(item.form),
            reason: item.reason,
            createdByUserId: item.createdByUserId,
            createdAt: item.createdAt.toISOString(),
          })
      ),
    }
  }

  async create(
    orgId: string,
    actorUserId: string,
    input: {
      quoteId: string
      mode: string
      carrierSlug: string
      form?: Partial<BookingFormSnapshot>
    }
  ) {
    const quote = await this.dao.getQuote(orgId, input.quoteId)
    if (!quote) throw new BookingServiceError("not_found", "Quote not found")
    if (quote.status !== "won") {
      throw new BookingServiceError("invalid", "Only won quotes can be booked")
    }
    if (!isFreightLaneMode(input.mode)) {
      throw new BookingServiceError("invalid", "Unknown booking mode")
    }
    const form = createCarrierForm(input.carrierSlug, input.form).snapshot()
    const row = await this.dao.insertBooking({
      orgId,
      quoteId: input.quoteId,
      mode: input.mode,
      carrierSlug: input.carrierSlug,
      form: asJson(form),
    })
    await this.dao.insertAmendment({
      bookingId: row.id,
      revision: 1,
      status: "requested",
      form: asJson(form),
      reason: "Created",
      createdByUserId: actorUserId,
    })
    return mapBooking(row)
  }

  async amend(
    orgId: string,
    id: string,
    actorUserId: string,
    input: { form: Partial<BookingFormSnapshot>; reason: string }
  ) {
    const current = await this.requireBooking(orgId, id)
    if (!canAmendBooking(current.status)) {
      throw new BookingServiceError(
        "invalid",
        "Cancelled bookings cannot be amended"
      )
    }
    const form = createCarrierForm(current.carrierSlug, input.form).snapshot()
    const updated = await this.dao.updateBooking(orgId, id, {
      form: asJson(form),
    })
    if (!updated)
      throw new BookingServiceError("not_found", "Booking not found")
    const amendments = await this.dao.listAmendments(id)
    await this.dao.insertAmendment({
      bookingId: id,
      revision: (amendments[0]?.revision ?? 0) + 1,
      status: current.status,
      form: asJson(form),
      reason: input.reason,
      createdByUserId: actorUserId,
    })
    return mapBooking(updated)
  }

  async confirm(orgId: string, id: string, actorUserId: string) {
    return this.transition(
      orgId,
      id,
      actorUserId,
      "confirmed",
      canConfirmBooking
    )
  }

  async cancel(orgId: string, id: string, actorUserId: string) {
    return this.transition(
      orgId,
      id,
      actorUserId,
      "cancelled",
      canCancelBooking
    )
  }

  async remove(orgId: string, id: string) {
    const current = await this.requireBooking(orgId, id)
    if (current.status === "confirmed") {
      throw new BookingServiceError(
        "invalid",
        "Cancel a confirmed booking before deleting it"
      )
    }
    await this.dao.deleteBooking(orgId, id)
  }

  private async transition(
    orgId: string,
    id: string,
    actorUserId: string,
    status: BookingStatus,
    allowed: (status: BookingStatus) => boolean
  ) {
    const current = await this.requireBooking(orgId, id)
    if (!allowed(current.status)) {
      throw new BookingServiceError(
        "invalid",
        `Cannot move booking from ${current.status} to ${status}`
      )
    }
    const updated = await this.dao.updateBooking(orgId, id, { status })
    if (!updated)
      throw new BookingServiceError("not_found", "Booking not found")
    const amendments = await this.dao.listAmendments(id)
    await this.dao.insertAmendment({
      bookingId: id,
      revision: (amendments[0]?.revision ?? 0) + 1,
      status,
      form: asJson(current.form),
      reason: status === "confirmed" ? "Confirmed" : "Cancelled",
      createdByUserId: actorUserId,
    })
    return mapBooking(updated)
  }

  private async requireBooking(orgId: string, id: string) {
    const row = await this.dao.getBooking(orgId, id)
    if (!row) throw new BookingServiceError("not_found", "Booking not found")
    return mapBooking(row)
  }
}
