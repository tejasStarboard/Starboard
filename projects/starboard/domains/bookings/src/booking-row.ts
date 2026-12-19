import type { FreightLaneMode } from "@workspace/quotes"

import type { BookingFormSnapshot } from "./forms/abstract-booking-carrier-form"
import type { BookingStatus } from "./status"

export type BookingRow = {
  id: string
  orgId: string
  quoteId: string
  mode: FreightLaneMode
  carrierSlug: string
  status: BookingStatus
  form: BookingFormSnapshot
  createdAt: string
  updatedAt: string
}
