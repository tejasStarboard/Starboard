import type { AuthSession } from "@workspace/auth/react"

/** Destination after sign-in / sign-up based on active org / elevated session. */
export function afterAuthPath(
  session: AuthSession | null
): "/" | "/select-org" {
  if (!session) return "/select-org"
  if (session.isSuperAdmin) return "/"
  return session.activeOrganizationId ? "/" : "/select-org"
}
