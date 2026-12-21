import { createFileRoute } from "@tanstack/react-router"

import { RecordEditor } from "@/components/editor/record-editor"

export const Route = createFileRoute("/cases/$caseId")({
  component: CaseRoute,
})

function CaseRoute() {
  const { caseId } = Route.useParams()
  return <RecordEditor kind="case" id={caseId} />
}
