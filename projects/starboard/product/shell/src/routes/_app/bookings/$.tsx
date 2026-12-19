import { createFileRoute } from "@tanstack/react-router"

import { RemoteMount } from "@/components/remote-mount"

export const Route = createFileRoute("/_app/bookings/$")({
  component: BookingsMfeRemoteSplatRoute,
})

function BookingsMfeRemoteSplatRoute() {
  return <RemoteMount name="bookings-mfe" basepath="/bookings" />
}
