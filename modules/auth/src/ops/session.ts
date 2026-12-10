import type { Session } from "../port"
import type { OpsCookiePayload } from "./cookie"

/** Synthetic subject for elevated sessions (never a BA user row). */
export const OPS_USER_ID = "sa"

export function opsPayloadToSession(
  payload: OpsCookiePayload,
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
          id: OPS_USER_ID,
          email,
          name: "Ops",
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
    isSuperAdmin: false,
    impersonating: false,
  }
}
