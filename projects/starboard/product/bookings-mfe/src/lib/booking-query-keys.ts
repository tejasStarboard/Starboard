import type { BookingListFilters } from "@/lib/booking-display"

export const bookingKeys = {
  all: ["bookings"] as const,
  list: (filters: BookingListFilters) =>
    [...bookingKeys.all, "list", filters] as const,
  detail: (bookingId: string) =>
    [...bookingKeys.all, "detail", bookingId] as const,
  customers: (query: string) =>
    [...bookingKeys.all, "customers", query] as const,
  wonQuotes: () => ["won-quotes"] as const,
  letterhead: () => ["letterhead"] as const,
  defaultTemplate: () => [...bookingKeys.all, "templates", "default"] as const,
  pack: () => [...bookingKeys.all, "pack"] as const,
  sections: () => [...bookingKeys.all, "templates", "sections"] as const,
}
