import { CreditCardIcon } from "@phosphor-icons/react"
import { contributions } from "@workspace/shell-kit"

export function register() {
  contributions.register({
    remoteId: "billing-mfe",
    activityBar: [
      {
        id: "billing-mfe",
        title: "Billing",
        icon: CreditCardIcon,
        to: "/billing",
        order: 70,
      },
    ],
  })
}
