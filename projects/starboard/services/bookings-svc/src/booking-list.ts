import type { BookingRow, BookingStatus } from "@workspace/bookings"

export type BookingListQuery = {
  q?: string
  customer?: string
  mode?: string[]
  status?: string[]
}

function includesText(haystack: string, needle: string): boolean {
  return haystack.toLowerCase().includes(needle)
}

export function matchesBookingListQuery(
  row: BookingRow,
  query: BookingListQuery
): boolean {
  const q = query.q?.trim().toLowerCase() ?? ""
  if (q) {
    const haystacks = [
      row.id,
      row.quoteId,
      row.quoteNumber,
      row.quoteShortId,
      row.externalBookingId,
      row.externalQuoteId,
    ]
    if (!haystacks.some((value) => includesText(value, q))) return false
  }
  const customer = query.customer?.trim().toLowerCase() ?? ""
  if (customer && !includesText(row.customerNameSnapshot ?? "", customer)) {
    return false
  }
  if (query.mode?.length && !query.mode.includes(row.mode)) return false
  if (query.status?.length && !query.status.includes(row.status)) return false
  return true
}

export function bookingStatusCounts(
  rows: BookingRow[]
): Record<BookingStatus, number> {
  const counts: Record<BookingStatus, number> = {
    requested: 0,
    confirmed: 0,
    cancelled: 0,
  }
  for (const row of rows) counts[row.status] += 1
  return counts
}
