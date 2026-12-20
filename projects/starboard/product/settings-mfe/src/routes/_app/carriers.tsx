import { createFileRoute } from "@tanstack/react-router"

import { CarriersView } from "@/components/carriers-view"
import { SettingsPage } from "@/components/settings-page"
import { getSectionMeta } from "@/lib/settings-meta"

export const Route = createFileRoute("/_app/carriers")({
  component: CarriersSettingsPage,
})

function CarriersSettingsPage() {
  return (
    <SettingsPage {...getSectionMeta("carriers")}>
      <CarriersView />
    </SettingsPage>
  )
}
