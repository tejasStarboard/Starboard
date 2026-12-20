import { createFileRoute } from "@tanstack/react-router"

import { BookingDashboard } from "@/components/booking-dashboard"
import { parseBookingListSearch } from "@/lib/booking-list-search"

export const Route = createFileRoute("/")({
  validateSearch: parseBookingListSearch,
  component: BookingDashboard,
})
