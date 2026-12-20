import type { PackDetails } from "@workspace/quotes-kernel"

import type { BookingStatus } from "./status"

/** Pack-agnostic booking spine. Industry payload lives in `details`. */
export type BookingRecord = {
  id: string
  orgId: string
  quoteId: string
  packId: string
  status: BookingStatus
  details: PackDetails
  createdAt: string
  updatedAt: string
}
