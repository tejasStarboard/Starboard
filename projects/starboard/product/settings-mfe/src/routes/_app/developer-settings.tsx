import { createFileRoute } from "@tanstack/react-router"

import { SettingsPage } from "@/components/settings-page"
import { getSectionMeta } from "@/lib/settings-meta"

export const Route = createFileRoute("/_app/developer-settings")({
  component: DeveloperSettingsSettingsPage,
})

function DeveloperSettingsSettingsPage() {
  return <SettingsPage {...getSectionMeta("developer-settings")} />
}
