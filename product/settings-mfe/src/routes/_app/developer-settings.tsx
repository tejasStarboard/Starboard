import { CodeIcon } from "@phosphor-icons/react"
import { createFileRoute } from "@tanstack/react-router"

import { SettingsPage } from "@/components/settings-page"

export const Route = createFileRoute("/_app/developer-settings")({
  component: DeveloperSettingsSettingsPage,
})

function DeveloperSettingsSettingsPage() {
  return (
    <SettingsPage
      title="Developer settings"
      description="API keys, webhooks, and developer tooling."
      icon={CodeIcon}
    />
  )
}
