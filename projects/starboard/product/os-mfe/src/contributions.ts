import { SquaresFourIcon } from "@phosphor-icons/react"
import { contributions } from "@workspace/shell-kit"

export function register() {
  contributions.register({
    remoteId: "os-mfe",
    activityBar: [
      {
        id: "os-mfe",
        title: "OS",
        icon: SquaresFourIcon,
        to: "/os",
        order: 40,
      },
    ],
  })
}
