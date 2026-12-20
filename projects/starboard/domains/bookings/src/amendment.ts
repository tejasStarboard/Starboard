import type { BookingStatus } from "@workspace/bookings-kernel"

import type { BookingFormSnapshot } from "./forms/abstract-booking-carrier-form"

/** Freight desk view of an amendment. Kernel amendments store the payload in `details`. */
export abstract class AbstractBookingAmendment {
  id: string
  bookingId: string
  revision: number
  status: BookingStatus
  form: BookingFormSnapshot
  reason: string | null
  createdByUserId: string | null
  createdAt: string

  constructor(input: {
    id: string
    bookingId: string
    revision: number
    status: BookingStatus
    form: BookingFormSnapshot
    reason: string | null
    createdByUserId: string | null
    createdAt: string
  }) {
    this.id = input.id
    this.bookingId = input.bookingId
    this.revision = input.revision
    this.status = input.status
    this.form = input.form
    this.reason = input.reason
    this.createdByUserId = input.createdByUserId
    this.createdAt = input.createdAt
  }
}

export class BookingAmendment extends AbstractBookingAmendment {}
