import { ChartLineUpIcon } from "@phosphor-icons/react"
import { createFileRoute } from "@tanstack/react-router"

import { SettingsPage } from "@/components/settings-page"

export const Route = createFileRoute("/_app/usage")({
  component: UsageSettingsPage,
})

function UsageSettingsPage() {
  return (
    <SettingsPage
      title="Usage"
      description="Seat usage, quotas, and consumption over time."
      icon={ChartLineUpIcon}
    />
  )
}
