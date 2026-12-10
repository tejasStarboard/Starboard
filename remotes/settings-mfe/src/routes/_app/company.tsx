import { BuildingsIcon } from "@phosphor-icons/react"
import { createFileRoute } from "@tanstack/react-router"

import { CompanyView } from "@/components/company-view"
import { SettingsPage } from "@/components/settings-page"

export const Route = createFileRoute("/_app/company")({
  component: CompanySettingsPage,
})

function CompanySettingsPage() {
  return (
    <SettingsPage
      title="Company"
      description="Company profile, branding, and business details."
      icon={BuildingsIcon}
    >
      <CompanyView />
    </SettingsPage>
  )
}
