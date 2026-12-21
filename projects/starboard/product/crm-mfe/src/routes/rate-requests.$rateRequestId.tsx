import { createFileRoute } from "@tanstack/react-router"

import { RecordEditor } from "@/components/editor/record-editor"

export const Route = createFileRoute("/rate-requests/$rateRequestId")({
  component: RateRequestRoute,
})

function RateRequestRoute() {
  const { rateRequestId } = Route.useParams()
  return <RecordEditor kind="rate_request" id={rateRequestId} />
}
