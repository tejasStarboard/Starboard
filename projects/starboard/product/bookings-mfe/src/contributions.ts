import { BoatIcon } from "@phosphor-icons/react"
import { contributions } from "@workspace/shell-kit"

export function register() {
  contributions.register({
    remoteId: "bookings-mfe",
    activityBar: [
      {
        id: "bookings-mfe",
        title: "Bookings",
        icon: BoatIcon,
        to: "/bookings",
        order: 22,
      },
    ],
  })
}
