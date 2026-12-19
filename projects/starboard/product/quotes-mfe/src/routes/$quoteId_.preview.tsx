import { createFileRoute } from "@tanstack/react-router"

import { QuotePdfPreview } from "@/components/pdf/quote-pdf-preview"

export const Route = createFileRoute("/$quoteId_/preview")({
  component: QuotePdfPreviewRoute,
})

function QuotePdfPreviewRoute() {
  const { quoteId } = Route.useParams()
  return <QuotePdfPreview quoteId={quoteId} />
}
