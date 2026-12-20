import { createFileRoute } from "@tanstack/react-router"

import { SettingsPage } from "@/components/settings-page"
import { getSectionMeta } from "@/lib/settings-meta"

export const Route = createFileRoute("/_app/usage")({
  component: UsageSettingsPage,
})

function UsageSettingsPage() {
  return <SettingsPage {...getSectionMeta("usage")} />
}
