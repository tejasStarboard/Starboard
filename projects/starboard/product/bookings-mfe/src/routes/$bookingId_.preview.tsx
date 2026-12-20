import { createFileRoute } from "@tanstack/react-router"

import { BookingPdfPreview } from "@/components/pdf/booking-pdf-preview"

export const Route = createFileRoute("/$bookingId_/preview")({
  component: BookingPdfPreviewRoute,
})

function BookingPdfPreviewRoute() {
  const { bookingId } = Route.useParams()
  return <BookingPdfPreview bookingId={bookingId} />
}
