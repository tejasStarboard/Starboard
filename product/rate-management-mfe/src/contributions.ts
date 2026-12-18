import { InvoiceIcon } from "@phosphor-icons/react"
import { contributions } from "@workspace/shell-kit"

export function register() {
  contributions.register({
    remoteId: "rate-management-mfe",
    activityBar: [
      {
        id: "rate-management-mfe",
        title: "Rate Management",
        icon: InvoiceIcon,
        to: "/rate-management",
        order: 30,
      },
    ],
  })
}
