import { createFileRoute } from "@tanstack/react-router"

import { SettingsPage } from "@/components/settings-page"
import { getSectionMeta } from "@/lib/settings-meta"

export const Route = createFileRoute("/_app/billing")({
  component: BillingSettingsPage,
})

function BillingSettingsPage() {
  return <SettingsPage {...getSectionMeta("billing")} />
}
