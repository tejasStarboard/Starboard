import { CalculatorIcon } from "@phosphor-icons/react"
import { createFileRoute } from "@tanstack/react-router"

import { SettingsPage } from "@/components/settings-page"

export const Route = createFileRoute("/_app/financial")({
  component: FinancialSettingsPage,
})

function FinancialSettingsPage() {
  return (
    <SettingsPage
      title="Financial"
      description="Financial defaults, currencies, and invoice settings."
      icon={CalculatorIcon}
    />
  )
}
