import type { PackDetails } from "@workspace/quotes-kernel"

import type { BookingStatus } from "./status"

/** Pack-agnostic amendment. Industry payload lives in `details`. */
export type BookingAmendmentRecord = {
  id: string
  bookingId: string
  revision: number
  status: BookingStatus
  details: PackDetails
  reason: string | null
  createdByUserId: string | null
  createdAt: string
}
