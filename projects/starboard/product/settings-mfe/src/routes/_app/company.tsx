import { createFileRoute } from "@tanstack/react-router"

import { CompanyView } from "@/components/company-view"
import { SettingsPage } from "@/components/settings-page"
import { getSectionMeta } from "@/lib/settings-meta"

export const Route = createFileRoute("/_app/company")({
  component: CompanySettingsPage,
})

function CompanySettingsPage() {
  return (
    <SettingsPage {...getSectionMeta("company")}>
      <CompanyView />
    </SettingsPage>
  )
}
