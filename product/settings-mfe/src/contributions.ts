import { GearSixIcon } from "@phosphor-icons/react"
import { contributions } from "@workspace/shell-kit"

export function register() {
  contributions.register({
    remoteId: "settings-mfe",
    activityBar: [
      {
        id: "settings-mfe",
        title: "Settings",
        icon: GearSixIcon,
        to: "/settings",
        order: 50,
        placement: "secondary",
      },
    ],
  })
}
