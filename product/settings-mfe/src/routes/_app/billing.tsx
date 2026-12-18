import { CurrencyDollarIcon } from "@phosphor-icons/react"
import { createFileRoute } from "@tanstack/react-router"

import { SettingsPage } from "@/components/settings-page"

export const Route = createFileRoute("/_app/billing")({
  component: BillingSettingsPage,
})

function BillingSettingsPage() {
  return (
    <SettingsPage
      title="Billing"
      description="Plans, payment methods, and invoices."
      icon={CurrencyDollarIcon}
    />
  )
}
