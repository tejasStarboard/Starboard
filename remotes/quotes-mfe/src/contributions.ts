import { ReceiptIcon } from "@phosphor-icons/react"
import { contributions } from "@workspace/shell-kit"

export function register() {
  contributions.register({
    remoteId: "quotes-mfe",
    activityBar: [
      {
        id: "quotes-mfe",
        title: "Quotes",
        icon: ReceiptIcon,
        to: "/quotes",
        order: 50,
      },
    ],
  })
}
