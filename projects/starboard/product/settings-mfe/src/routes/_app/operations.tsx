import { FactoryIcon } from "@phosphor-icons/react"
import { createFileRoute } from "@tanstack/react-router"

import { SettingsPage } from "@/components/settings-page"

export const Route = createFileRoute("/_app/operations")({
  component: OperationsSettingsPage,
})

function OperationsSettingsPage() {
  return (
    <SettingsPage
      title="Operations"
      description="Operational defaults for freight workflows."
      icon={FactoryIcon}
    />
  )
}
