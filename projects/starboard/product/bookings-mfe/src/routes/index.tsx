import { createFileRoute } from "@tanstack/react-router"

import { BookingDashboard } from "@/components/booking-dashboard"

export const Route = createFileRoute("/")({
  validateSearch: (search: Record<string, unknown>) => ({
    quoteId: typeof search.quoteId === "string" ? search.quoteId : undefined,
  }),
  component: BookingDashboard,
})
