import { BrowserIcon } from "@phosphor-icons/react"
import { createFileRoute } from "@tanstack/react-router"

import { SettingsPage } from "@/components/settings-page"

export const Route = createFileRoute("/_app/front")({
  component: FrontSettingsPage,
})

function FrontSettingsPage() {
  return (
    <SettingsPage
      title="Front"
      description="Front integration and shared inbox settings."
      icon={BrowserIcon}
    />
  )
}
