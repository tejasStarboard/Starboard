import type { BindableRecord, DocumentPackKind } from "@workspace/documents"

import {
  bookingToBindableRecord,
  sampleBookingRecord,
  type BookingListItem,
} from "@/lib/booking-record"
import { quoteToBindableRecord, sampleFreightRecord } from "@/lib/quote-record"

export function previewRecord(input: {
  packKind: DocumentPackKind
  quote: Parameters<typeof quoteToBindableRecord>[0] | undefined
  booking: Parameters<typeof bookingToBindableRecord>[0] | undefined
}): BindableRecord {
  if (input.packKind === "booking") {
    return input.booking
      ? bookingToBindableRecord(input.booking)
      : sampleBookingRecord()
  }
  return input.quote
    ? quoteToBindableRecord(input.quote)
    : sampleFreightRecord()
}

export function previewItems(input: {
  packKind: DocumentPackKind
  quotes: Array<{
    id: string
    quoteNumber: string
    customerNameSnapshot: string | null
  }>
  bookings: BookingListItem[]
}) {
  if (input.packKind === "booking") {
    return input.bookings.map((item) => ({
      id: item.id,
      quoteNumber: item.quoteShortId || item.quoteNumber,
      customerNameSnapshot: item.customerNameSnapshot,
    }))
  }
  return input.quotes
}
