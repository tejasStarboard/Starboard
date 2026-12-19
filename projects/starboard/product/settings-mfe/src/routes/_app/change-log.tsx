import { NewspaperIcon } from "@phosphor-icons/react"
import { createFileRoute } from "@tanstack/react-router"

import { SettingsPage } from "@/components/settings-page"

export const Route = createFileRoute("/_app/change-log")({
  component: ChangeLogSettingsPage,
})

function ChangeLogSettingsPage() {
  return (
    <SettingsPage
      title="Change Log"
      description="Product updates and release notes."
      icon={NewspaperIcon}
    />
  )
}
