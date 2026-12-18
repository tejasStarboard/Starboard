import type { Session } from "../port"
import type { SuperadminCookiePayload } from "./cookie"

/** Synthetic subject for break-glass elevated sessions (never a BA user row). */
export const SUPERADMIN_USER_ID = "sa"

export function superadminPayloadToSession(
  payload: SuperadminCookiePayload,
  email: string,
  impersonatedUser?: { id: string; email: string; name?: string | null } | null
): Session {
  const impersonating = Boolean(payload.impersonateUserId)
  const user =
    impersonating && impersonatedUser
      ? {
          id: impersonatedUser.id,
          email: impersonatedUser.email,
          name: impersonatedUser.name ?? null,
        }
      : {
          id: SUPERADMIN_USER_ID,
          email,
          name: "Superadmin",
        }

  return {
    user,
    activeOrganizationId: payload.activeOrganizationId,
    memberId: payload.impersonateMemberId,
    isSuperAdmin: true,
    impersonating,
    expiresAt: new Date(payload.exp),
  }
}

export function asNormalSession(
  session: Omit<Session, "isSuperAdmin" | "impersonating"> &
    Partial<Pick<Session, "isSuperAdmin" | "impersonating">>
): Session {
  return {
    ...session,
    // Preserve BA user.is_superadmin; only the admin cookie path forces true.
    isSuperAdmin: Boolean(session.isSuperAdmin),
    impersonating: false,
  }
}
