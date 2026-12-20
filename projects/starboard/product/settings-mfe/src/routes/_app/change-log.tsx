import { createFileRoute } from "@tanstack/react-router"

import { SettingsPage } from "@/components/settings-page"
import { getSectionMeta } from "@/lib/settings-meta"

export const Route = createFileRoute("/_app/change-log")({
  component: ChangeLogSettingsPage,
})

function ChangeLogSettingsPage() {
  return <SettingsPage {...getSectionMeta("change-log")} />
}
