export const BOOKING_STATUSES = ["requested", "confirmed", "cancelled"] as const

export type BookingStatus = (typeof BOOKING_STATUSES)[number]

export const BOOKING_STATUS_LABELS: Record<BookingStatus, string> = {
  requested: "Requested",
  confirmed: "Confirmed",
  cancelled: "Cancelled",
}

export function isBookingStatus(value: string): value is BookingStatus {
  return (BOOKING_STATUSES as readonly string[]).includes(value)
}

export function canConfirmBooking(status: BookingStatus): boolean {
  return status === "requested"
}

export function canCancelBooking(status: BookingStatus): boolean {
  return status === "requested" || status === "confirmed"
}

export function canAmendBooking(status: BookingStatus): boolean {
  return status === "requested" || status === "confirmed"
}
