import { NetworkIcon } from "@phosphor-icons/react"
import { createFileRoute } from "@tanstack/react-router"

import { SettingsPage } from "@/components/settings-page"

export const Route = createFileRoute("/_app/starboard-network")({
  component: StarboardNetworkSettingsPage,
})

function StarboardNetworkSettingsPage() {
  return (
    <SettingsPage
      title="Starboard Network"
      description="Network participation and partner visibility."
      icon={NetworkIcon}
    />
  )
}
