import { createFileRoute } from "@tanstack/react-router"

import { SettingsPage } from "@/components/settings-page"
import { getSectionMeta } from "@/lib/settings-meta"

export const Route = createFileRoute("/_app/front")({
  component: FrontSettingsPage,
})

function FrontSettingsPage() {
  return <SettingsPage {...getSectionMeta("front")} />
}
