import {
  BookingAmendment,
  createCarrierForm,
  FREIGHT_BOOKING_PACK_ID,
  asForm,
  freightDetails,
  freightView,
  freezeBookingCargo,
  seedBookingForm,
  type BookingDetailRow,
  type BookingFormSnapshot,
  type BookingRow,
} from "@workspace/bookings"
import {
  canAmendBooking,
  canCancelBooking,
  canConfirmBooking,
  isBookingStatus,
  type BookingStatus,
} from "@workspace/bookings-kernel"
import { isFreightLaneMode } from "@workspace/quotes"

import { asDetails, asJson } from "./booking-details"
import { quoteContextFromQuote } from "./quote-context"
import {
  bookingStatusCounts,
  matchesBookingListQuery,
  type BookingListQuery,
} from "./booking-list"
import type { BookingDao } from "./dao/booking.dao"
import type { PackCatalogService } from "./services/pack-catalog.service"

export class BookingServiceError extends Error {
  constructor(
    readonly code: "not_found" | "invalid",
    message: string
  ) {
    super(message)
    this.name = "BookingServiceError"
  }
}

function mapBooking(row: {
  id: string
  orgId: string
  quoteId: string
  packId: string
  status: string
  details: unknown
  createdAt: Date
  updatedAt: Date
  quoteNumber?: string
  quoteShortId?: string
  customerNameSnapshot?: string | null
  ownerUserId?: string | null
  ownerName?: string | null
}): BookingRow {
  if (!isBookingStatus(row.status)) {
    throw new BookingServiceError("invalid", "Unknown booking status")
  }
  const details = asDetails(row.details)
  const freight = freightView(details)
  if (!isFreightLaneMode(freight.mode)) {
    throw new BookingServiceError("invalid", "Unknown booking mode")
  }
  return {
    id: row.id,
    orgId: row.orgId,
    quoteId: row.quoteId,
    packId: row.packId,
    status: row.status,
    details,
    mode: freight.mode,
    carrierSlug: freight.carrierSlug,
    form: freight.form,
    externalBookingId: freight.externalBookingId,
    externalQuoteId: freight.externalQuoteId,
    quoteNumber: row.quoteNumber ?? "",
    quoteShortId: row.quoteShortId ?? "",
    customerNameSnapshot: row.customerNameSnapshot ?? null,
    ownerUserId: row.ownerUserId ?? null,
    ownerName: row.ownerName?.trim() || null,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  }
}

function mapBookingDetail(row: {
  id: string
  orgId: string
  quoteId: string
  packId: string
  status: string
  details: unknown
  createdAt: Date
  updatedAt: Date
  quoteNumber?: string
  quoteShortId?: string
  customerNameSnapshot?: string | null
  ownerUserId?: string | null
  ownerName?: string | null
  quoteDetails?: unknown
  quoteValidFrom?: Date | null
  quoteValidTo?: Date | null
  quoteDisplayCurrency?: string | null
}): BookingDetailRow {
  const booking = mapBooking(row)
  const quote = quoteContextFromQuote({
    details: row.quoteDetails,
    validFrom: row.quoteValidFrom,
    validTo: row.quoteValidTo,
    displayCurrency: row.quoteDisplayCurrency,
    mode: booking.mode,
  })
  return {
    ...booking,
    ...quote,
    form: asForm({
      ...booking.form,
      ...seedBookingForm(booking.form, quote),
    }),
  }
}

export class BookingService {
  constructor(
    private readonly dao: BookingDao,
    private readonly packs: PackCatalogService
  ) {}

  listWonQuotes(orgId: string) {
    return this.dao.listWonQuotes(orgId)
  }

  async searchCustomers(
    orgId: string,
    query: { q?: string; limit?: number } = {}
  ) {
    await this.packs.getInstalled(orgId)
    return this.dao.searchCustomers(orgId, query)
  }

  async list(orgId: string, query: BookingListQuery = {}) {
    await this.packs.getInstalled(orgId)
    const rows = (await this.dao.listBookings(orgId)).map(mapBooking)
    const matched = rows.filter((row) =>
      matchesBookingListQuery(row, { ...query, status: undefined })
    )
    const items = query.status?.length
      ? matched.filter((row) => query.status?.includes(row.status))
      : matched
    return {
      items,
      total: items.length,
      statusCounts: bookingStatusCounts(matched),
    }
  }

  async get(orgId: string, id: string) {
    const row = await this.dao.getBooking(orgId, id)
    if (!row) throw new BookingServiceError("not_found", "Booking not found")
    const amendments = await this.dao.listAmendments(id)
    return {
      booking: mapBookingDetail(row),
      amendments: amendments.map((item) => {
        const details = asDetails(item.details)
        return new BookingAmendment({
          id: item.id,
          bookingId: item.bookingId,
          revision: item.revision,
          status: item.status as BookingStatus,
          form: freightView(details).form,
          reason: item.reason,
          createdByUserId: item.createdByUserId,
          createdAt: item.createdAt.toISOString(),
        })
      }),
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
      externalBookingId?: string
      externalQuoteId?: string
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
    const pack = await this.packs.getInstalled(orgId)
    const quoteContext = quoteContextFromQuote({
      details: quote.details,
      validFrom: quote.validFrom,
      validTo: quote.validTo,
      displayCurrency: quote.displayCurrency,
      mode: input.mode,
    })
    const form = createCarrierForm(
      input.carrierSlug,
      seedBookingForm(input.form, quoteContext)
    ).snapshot()
    const details = freightDetails({
      mode: input.mode,
      carrierSlug: input.carrierSlug,
      form,
      externalBookingId: input.externalBookingId,
      externalQuoteId: input.externalQuoteId,
    })
    const row = await this.dao.insertBooking({
      orgId,
      quoteId: input.quoteId,
      packId: pack.id || FREIGHT_BOOKING_PACK_ID,
      details: asJson(details),
    })
    await this.dao.insertAmendment({
      bookingId: row.id,
      revision: 1,
      status: "requested",
      details: asJson(details),
      reason: "Created",
      createdByUserId: actorUserId,
    })
    return mapBooking(row)
  }

  async amend(
    orgId: string,
    id: string,
    actorUserId: string,
    input: {
      form: Partial<BookingFormSnapshot>
      reason: string
      externalBookingId?: string
      externalQuoteId?: string
    }
  ) {
    const current = await this.requireBooking(orgId, id)
    if (!canAmendBooking(current.status)) {
      throw new BookingServiceError(
        "invalid",
        "Cancelled bookings cannot be amended"
      )
    }
    const quote = await this.dao.getQuote(orgId, current.quoteId)
    const quoteContext = quoteContextFromQuote({
      details: quote?.details,
      validFrom: quote?.validFrom,
      validTo: quote?.validTo,
      displayCurrency: quote?.displayCurrency,
      mode: current.mode,
    })
    const form = createCarrierForm(
      current.carrierSlug,
      freezeBookingCargo(input.form, current.form, quoteContext)
    ).snapshot()
    const details = freightDetails({
      mode: current.mode,
      carrierSlug: current.carrierSlug,
      form,
      externalBookingId: input.externalBookingId ?? current.externalBookingId,
      externalQuoteId: input.externalQuoteId ?? current.externalQuoteId,
    })
    const updated = await this.dao.updateBooking(orgId, id, {
      details: asJson(details),
    })
    if (!updated)
      throw new BookingServiceError("not_found", "Booking not found")
    const amendments = await this.dao.listAmendments(id)
    await this.dao.insertAmendment({
      bookingId: id,
      revision: (amendments[0]?.revision ?? 0) + 1,
      status: current.status,
      details: asJson(details),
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
      details: asJson(current.details),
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
