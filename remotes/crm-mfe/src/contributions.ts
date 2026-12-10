import { IdentificationBadgeIcon } from "@phosphor-icons/react"
import { contributions } from "@workspace/shell-kit"

export function register() {
  contributions.register({
    remoteId: "crm-mfe",
    activityBar: [
      {
        id: "crm-mfe",
        title: "CRM",
        icon: IdentificationBadgeIcon,
        to: "/crm",
        order: 50,
      },
    ],
  })
}
