import { FlagIcon } from "@phosphor-icons/react"
import { contributions } from "@workspace/shell-kit"

export function register() {
  contributions.register({
    remoteId: "feature-flags-mfe",
    activityBar: [
      {
        id: "feature-flags-mfe",
        title: "Feature flags",
        icon: FlagIcon,
        to: "/feature-flags",
        order: 20,
      },
    ],
  })
}
