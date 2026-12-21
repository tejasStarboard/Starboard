import { createFileRoute } from "@tanstack/react-router"

import { RecordEditor } from "@/components/editor/record-editor"

export const Route = createFileRoute("/leads/$leadId")({
  component: LeadRoute,
})

function LeadRoute() {
  const { leadId } = Route.useParams()
  return <RecordEditor kind="lead" id={leadId} />
}
