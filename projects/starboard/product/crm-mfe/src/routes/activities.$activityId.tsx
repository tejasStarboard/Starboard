import { createFileRoute } from "@tanstack/react-router"

import { RecordEditor } from "@/components/editor/record-editor"

export const Route = createFileRoute("/activities/$activityId")({
  component: ActivityRoute,
})

function ActivityRoute() {
  const { activityId } = Route.useParams()
  return <RecordEditor kind="activity" id={activityId} />
}
