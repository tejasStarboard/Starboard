import { apiRequest } from "@workspace/api-client"
import type {
  BookingAmendment,
  BookingDetailRow,
  BookingFormSnapshot,
  BookingRow,
} from "@workspace/bookings"

export type WonQuote = {
  id: string
  quoteNumber: string
  shortId: string
  status: string
  customerNameSnapshot: string | null
  details: Record<string, unknown>
  rfqNumber: string
}

export type BookingListQuery = {
  q?: string
  customer?: string
  mode?: string[]
  status?: string[]
}

export type BookingListResult = {
  items: BookingRow[]
  total: number
  statusCounts: Record<string, number>
}

function listQueryString(query: BookingListQuery): string {
  const params = new URLSearchParams()
  if (query.q) params.set("q", query.q)
  if (query.customer) params.set("customer", query.customer)
  for (const mode of query.mode ?? []) params.append("mode", mode)
  for (const status of query.status ?? []) params.append("status", status)
  const encoded = params.toString()
  return encoded ? `?${encoded}` : ""
}

export async function searchBookingCustomers(
  q = "",
  limit?: number
): Promise<string[]> {
  const params = new URLSearchParams()
  if (q.trim()) params.set("q", q.trim())
  if (limit != null) params.set("limit", String(limit))
  const query = params.toString()
  const body = await apiRequest<{ items: string[] }>(
    `/api/v1/bookings/customers${query ? `?${query}` : ""}`
  )
  return body.items
}

export async function listWonQuotes(): Promise<WonQuote[]> {
  const body = await apiRequest<{ items: WonQuote[] }>(
    "/api/v1/bookings/won-quotes"
  )
  return body.items
}

export async function listBookings(
  query: BookingListQuery = {}
): Promise<BookingListResult> {
  return apiRequest(`/api/v1/bookings/bookings${listQueryString(query)}`)
}

export async function getBooking(id: string): Promise<{
  booking: BookingDetailRow
  amendments: BookingAmendment[]
}> {
  return apiRequest(`/api/v1/bookings/bookings/${id}`)
}

export async function createBooking(input: {
  quoteId: string
  mode: string
  carrierSlug: string
  form?: Partial<BookingFormSnapshot>
  externalBookingId?: string
  externalQuoteId?: string
}): Promise<BookingRow> {
  return apiRequest("/api/v1/bookings/bookings", {
    method: "POST",
    body: JSON.stringify(input),
  })
}

export async function amendBooking(
  id: string,
  input: {
    form: BookingFormSnapshot
    reason: string
    externalBookingId?: string
    externalQuoteId?: string
  }
): Promise<BookingRow> {
  return apiRequest(`/api/v1/bookings/bookings/${id}/amend`, {
    method: "POST",
    body: JSON.stringify(input),
  })
}

export async function confirmBooking(id: string): Promise<BookingRow> {
  return apiRequest(`/api/v1/bookings/bookings/${id}/confirm`, {
    method: "POST",
  })
}

export async function cancelBooking(id: string): Promise<BookingRow> {
  return apiRequest(`/api/v1/bookings/bookings/${id}/cancel`, {
    method: "POST",
  })
}

export async function deleteBooking(id: string): Promise<void> {
  await apiRequest(`/api/v1/bookings/bookings/${id}`, { method: "DELETE" })
}
