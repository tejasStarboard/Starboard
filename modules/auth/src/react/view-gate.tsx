import type { ReactNode } from "react"

import { useAuth } from "./context"
import { usePermissions } from "./permissions-context"

export type ViewGateProps = {
  /** Permission string (1B), e.g. `quotes:write`. */
  permission: string
  children: ReactNode
}

/**
 * Renders children only when the active org membership includes `permission`.
 * Returns `null` when denied (unmount — do not use CSS hide).
 * Superadmin always passes.
 */
export function ViewGate({ permission, children }: ViewGateProps) {
  const { session } = useAuth()
  const { hasPermission, isPending } = usePermissions()

  if (session?.isSuperAdmin) return children
  if (isPending) return null
  if (!hasPermission(permission)) return null
  return children
}
