import { ShareNetworkIcon } from "@phosphor-icons/react"
import { contributions } from "@workspace/shell-kit"

export function register() {
  contributions.register({
    remoteId: "network-mfe",
    activityBar: [
      {
        id: "network-mfe",
        title: "Network",
        icon: ShareNetworkIcon,
        to: "/network",
        order: 50,
      },
    ],
  })
}
