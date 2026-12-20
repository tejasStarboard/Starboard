import { createFileRoute } from "@tanstack/react-router"

import { SettingsPage } from "@/components/settings-page"
import { TeamView } from "@/components/team-view"
import { getSectionMeta } from "@/lib/settings-meta"

export const Route = createFileRoute("/_app/team")({
  component: TeamSettingsPage,
})

function TeamSettingsPage() {
  return (
    <SettingsPage {...getSectionMeta("team")}>
      <TeamView />
    </SettingsPage>
  )
}
