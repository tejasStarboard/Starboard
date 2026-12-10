import { InvoiceIcon } from "@phosphor-icons/react"
import { createFileRoute } from "@tanstack/react-router"

import { SettingsPage } from "@/components/settings-page"

export const Route = createFileRoute("/_app/quote-tool")({
  component: QuoteToolSettingsPage,
})

function QuoteToolSettingsPage() {
  return (
    <SettingsPage
      title="Quote Tool"
      description="Configure quoting behavior and rate preferences."
      icon={InvoiceIcon}
    />
  )
}
