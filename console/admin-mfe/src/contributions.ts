import { BuildingsIcon } from "@phosphor-icons/react"
import { contributions } from "@workspace/shell-kit"

export function register() {
  contributions.register({
    remoteId: "admin-mfe",
    activityBar: [
      {
        id: "admin-mfe",
        title: "Orgs",
        icon: BuildingsIcon,
        to: "/admin/orgs",
        order: 10,
      },
    ],
  })
}
