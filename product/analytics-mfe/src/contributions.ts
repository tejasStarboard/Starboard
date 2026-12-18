import { ChartLineUpIcon } from "@phosphor-icons/react"
import { contributions } from "@workspace/shell-kit"

export function register() {
  contributions.register({
    remoteId: "analytics-mfe",
    activityBar: [
      {
        id: "analytics-mfe",
        title: "Analytics",
        icon: ChartLineUpIcon,
        to: "/analytics",
        order: 60,
      },
    ],
  })
}
