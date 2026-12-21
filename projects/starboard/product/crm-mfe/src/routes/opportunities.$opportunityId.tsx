import { createFileRoute } from "@tanstack/react-router"

import { RecordEditor } from "@/components/editor/record-editor"

export const Route = createFileRoute("/opportunities/$opportunityId")({
  component: OpportunityRoute,
})

function OpportunityRoute() {
  const { opportunityId } = Route.useParams()
  return <RecordEditor kind="opportunity" id={opportunityId} />
}
