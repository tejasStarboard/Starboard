import type { BookingFormSnapshot } from "@workspace/bookings"

import type { BookingService } from "./service"

export class BookingManager {
  constructor(private readonly service: BookingService) {}

  listWonQuotes(orgId: string) {
    return this.service.listWonQuotes(orgId)
  }

  list(orgId: string) {
    return this.service.list(orgId)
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
    }
  ) {
    return this.service.create(orgId, actorUserId, input)
  }

  amend(
    orgId: string,
    id: string,
    actorUserId: string,
    input: { form: Partial<BookingFormSnapshot>; reason: string }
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
