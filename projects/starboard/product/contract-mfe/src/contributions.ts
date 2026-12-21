import { InvoiceIcon } from "@phosphor-icons/react"
import { contributions } from "@workspace/shell-kit"

export function register() {
  contributions.register({
    remoteId: "contract-mfe",
    activityBar: [
      {
        id: "contract-mfe",
        title: "Contracts",
        icon: InvoiceIcon,
        to: "/contracts",
        order: 30,
      },
    ],
  })
}
