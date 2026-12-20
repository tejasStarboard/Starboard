import type { BookingFormSnapshot } from "@workspace/bookings"

import type { BookingService } from "./service"

export class BookingManager {
  constructor(private readonly service: BookingService) {}

  listWonQuotes(orgId: string) {
    return this.service.listWonQuotes(orgId)
  }

  searchCustomers(orgId: string, query?: { q?: string; limit?: number }) {
    return this.service.searchCustomers(orgId, query)
  }

  list(
    orgId: string,
    query?: {
      q?: string
      customer?: string
      mode?: string[]
      status?: string[]
    }
  ) {
    return this.service.list(orgId, query)
  }

  get(orgId: string, id: string) {
    return this.service.get(orgId, id)
  }

  create(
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
    return this.service.create(orgId, actorUserId, input)
  }

  amend(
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
    return this.service.amend(orgId, id, actorUserId, input)
  }

  confirm(orgId: string, id: string, actorUserId: string) {
    return this.service.confirm(orgId, id, actorUserId)
  }

  cancel(orgId: string, id: string, actorUserId: string) {
    return this.service.cancel(orgId, id, actorUserId)
  }

  remove(orgId: string, id: string) {
    return this.service.remove(orgId, id)
  }
}
