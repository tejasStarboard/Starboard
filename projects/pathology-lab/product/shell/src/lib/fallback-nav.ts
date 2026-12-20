import { CubeIcon, ReceiptIcon } from "@phosphor-icons/react"
import type { ActivityBarItem } from "@workspace/shell-kit"

/**
 * Host-owned activity bar entries so every remote stays visible even when its
 * contribution module cannot load.
 */
export const fallbackActivityBar: ActivityBarItem[] = [
  {
    id: "quotes-mfe",
    title: "Quotes",
    icon: ReceiptIcon,
    to: "/quotes",
    order: 20,
  },
  // <turbo-gen:fallback-nav>
]

/** Default icon for remotes added by `pnpm gen:remote`. */
export const generatedRemoteIcon = CubeIcon
