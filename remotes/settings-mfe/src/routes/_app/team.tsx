import { UsersIcon } from "@phosphor-icons/react"
import { createFileRoute } from "@tanstack/react-router"

import { SettingsPage } from "@/components/settings-page"
import { TeamView } from "@/components/team-view"

export const Route = createFileRoute("/_app/team")({
  component: TeamSettingsPage,
})

function TeamSettingsPage() {
  return (
    <SettingsPage
      title="Team"
      description="Members, roles, and access controls."
      icon={UsersIcon}
    >
      <TeamView />
    </SettingsPage>
  )
}
