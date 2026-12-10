import { EnvelopeSimpleIcon } from "@phosphor-icons/react"
import { createFileRoute } from "@tanstack/react-router"

import { SettingsPage } from "@/components/settings-page"

export const Route = createFileRoute("/_app/email-agent")({
  component: EmailAgentSettingsPage,
})

function EmailAgentSettingsPage() {
  return (
    <SettingsPage
      title="Email Agent"
      description="Automations and mailboxes for the email agent."
      icon={EnvelopeSimpleIcon}
    />
  )
}
