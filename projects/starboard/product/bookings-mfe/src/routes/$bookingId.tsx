import { createFileRoute } from "@tanstack/react-router"

import { BookingDetail } from "@/components/booking-detail"

export const Route = createFileRoute("/$bookingId")({
  component: BookingDetailRoute,
})

function BookingDetailRoute() {
  const { bookingId } = Route.useParams()
  return <BookingDetail bookingId={bookingId} />
}
