import { useEffect, type ReactNode } from "react"

import { useAuth } from "./context"
import { shellHref } from "./shell-origin"

function defaultLoginHref(): string {
  return shellHref("/login")
}

function defaultSelectOrgHref(): string {
  return shellHref("/select-org")
}

export type OrgBoundaryProps = {
  children: ReactNode
  /** Where to send signed-out users. */
  loginHref?: string
  /** Where to send signed-in users without an active org. */
  selectOrgHref?: string
}

/**
 * Requires a signed-in user with an active organization (unless elevated).
 * Use for tenant-scoped trees (not login / signup / select-org).
 */
export function OrgBoundary({
  children,
  loginHref = defaultLoginHref(),
  selectOrgHref = defaultSelectOrgHref(),
}: OrgBoundaryProps) {
  const { session, isPending } = useAuth()

  useEffect(() => {
    if (isPending) return
    if (typeof window === "undefined") return

    if (!session) {
      if (window.location.pathname === "/login") return
      window.location.assign(loginHref)
      return
    }

    if (session.isSuperAdmin) return
    if (session.activeOrganizationId) return
    if (window.location.pathname === "/select-org") return
    window.location.assign(selectOrgHref)
  }, [isPending, session, loginHref, selectOrgHref])

  if (isPending) return null
  if (!session) return null
  if (session.isSuperAdmin) return children
  if (!session.activeOrganizationId) return null

  return children
}
