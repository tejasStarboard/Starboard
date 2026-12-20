import { BuildingsIcon, FlagIcon } from "@phosphor-icons/react"
import type { ActivityBarItem } from "@workspace/shell-kit"

/**
 * Host-owned activity bar entries so every remote stays visible even when its
 * contribution module cannot load.
 */
export const fallbackActivityBar: ActivityBarItem[] = [
  {
    id: "admin-mfe",
    title: "Orgs",
    icon: BuildingsIcon,
    to: "/admin/orgs",
    order: 10,
  },
  {
    id: "feature-flags-mfe",
    title: "Feature flags",
    icon: FlagIcon,
    to: "/feature-flags",
    order: 20,
  },
]
