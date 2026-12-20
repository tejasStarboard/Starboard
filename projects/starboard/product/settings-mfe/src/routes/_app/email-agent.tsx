import { createFileRoute } from "@tanstack/react-router"

import { SettingsPage } from "@/components/settings-page"
import { getSectionMeta } from "@/lib/settings-meta"

export const Route = createFileRoute("/_app/email-agent")({
  component: EmailAgentSettingsPage,
})

function EmailAgentSettingsPage() {
  return <SettingsPage {...getSectionMeta("email-agent")} />
}
