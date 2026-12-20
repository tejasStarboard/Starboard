import { createFileRoute } from "@tanstack/react-router"

import { SettingsPage } from "@/components/settings-page"
import { getSectionMeta } from "@/lib/settings-meta"

export const Route = createFileRoute("/_app/starboard-network")({
  component: StarboardNetworkSettingsPage,
})

function StarboardNetworkSettingsPage() {
  return <SettingsPage {...getSectionMeta("starboard-network")} />
}
