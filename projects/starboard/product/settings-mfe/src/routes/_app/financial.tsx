import { createFileRoute } from "@tanstack/react-router"

import { SettingsPage } from "@/components/settings-page"
import { getSectionMeta } from "@/lib/settings-meta"

export const Route = createFileRoute("/_app/financial")({
  component: FinancialSettingsPage,
})

function FinancialSettingsPage() {
  return <SettingsPage {...getSectionMeta("financial")} />
}
