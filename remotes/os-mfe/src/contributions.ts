import { CubeIcon } from "@phosphor-icons/react"
import { contributions } from "@workspace/shell-kit"

export function register() {
  contributions.register({
    remoteId: "os-mfe",
    activityBar: [
      {
        id: "os-mfe",
        title: "OS",
        icon: CubeIcon,
        to: "/os",
        order: 50,
        
      },
    ],
  })
}
