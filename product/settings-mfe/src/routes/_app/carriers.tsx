import { KeyIcon } from "@phosphor-icons/react"
import { createFileRoute } from "@tanstack/react-router"

import { CarriersView } from "@/components/carriers-view"
import { SettingsPage } from "@/components/settings-page"

export const Route = createFileRoute("/_app/carriers")({
  component: CarriersSettingsPage,
})

function CarriersSettingsPage() {
  return (
    <SettingsPage
      title="Carriers"
      description="Manage carrier portal credentials and connections."
      icon={KeyIcon}
    >
      <CarriersView />
    </SettingsPage>
  )
}
