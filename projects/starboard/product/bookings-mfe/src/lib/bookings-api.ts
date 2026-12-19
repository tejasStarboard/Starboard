import { apiRequest } from "@workspace/api-client"
import type {
  BookingAmendment,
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

export async function listWonQuotes(): Promise<WonQuote[]> {
  const body = await apiRequest<{ items: WonQuote[] }>(
    "/api/v1/bookings/won-quotes"
  )
  return body.items
}

export async function listBookings(): Promise<BookingRow[]> {
  const body = await apiRequest<{ items: BookingRow[] }>(
    "/api/v1/bookings/bookings"
  )
  return body.items
}

export async function getBooking(id: string): Promise<{
  booking: BookingRow
  amendments: BookingAmendment[]
}> {
  return apiRequest(`/api/v1/bookings/bookings/${id}`)
}

export async function createBooking(input: {
  quoteId: string
  mode: string
  carrierSlug: string
  form?: Partial<BookingFormSnapshot>
}): Promise<BookingRow> {
  return apiRequest("/api/v1/bookings/bookings", {
    method: "POST",
    body: JSON.stringify(input),
  })
}

export async function amendBooking(
  id: string,
  input: { form: BookingFormSnapshot; reason: string }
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
