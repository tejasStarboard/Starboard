import { createFileRoute } from "@tanstack/react-router"

import { RemoteMount } from "@/components/remote-mount"

export const Route = createFileRoute("/_app/bookings/")({
  validateSearch: (search: Record<string, unknown>) => ({
    quoteId: typeof search.quoteId === "string" ? search.quoteId : undefined,
  }),
  component: BookingsMfeRemoteRoute,
})

function BookingsMfeRemoteRoute() {
  return <RemoteMount name="bookings-mfe" basepath="/bookings" />
}
