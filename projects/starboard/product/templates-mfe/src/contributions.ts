import { FileTextIcon } from "@phosphor-icons/react"
import { contributions } from "@workspace/shell-kit"

export function register() {
  contributions.register({
    remoteId: "templates-mfe",
    activityBar: [
      {
        id: "templates-mfe",
        title: "Templates",
        icon: FileTextIcon,
        to: "/templates",
        order: 25,
      },
    ],
  })
}
