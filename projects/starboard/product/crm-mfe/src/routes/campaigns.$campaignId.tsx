import { createFileRoute } from "@tanstack/react-router"

import { RecordEditor } from "@/components/editor/record-editor"

export const Route = createFileRoute("/campaigns/$campaignId")({
  component: CampaignRoute,
})

function CampaignRoute() {
  const { campaignId } = Route.useParams()
  return <RecordEditor kind="campaign" id={campaignId} />
}
