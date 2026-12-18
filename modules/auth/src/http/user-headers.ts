import type { Session } from "../port"

/** Gateway → service identity headers (set after session check). */
export const USER_ID_HEADER = "x-user-id"
export const USER_EMAIL_HEADER = "x-user-email"
export const USER_NAME_HEADER = "x-user-name"
export const ORG_ID_HEADER = "x-org-id"
export const MEMBER_ID_HEADER = "x-member-id"
/** Set by gateway when session.isSuperAdmin — services bypass RBAC. */
export const SUPERADMIN_HEADER = "x-superadmin"

export type RequestUser = Session["user"]

export type RequestMembership = {
  organizationId: string
  memberId: string | null
}

export function applyUserHeaders(headers: Headers, user: RequestUser): Headers {
  const next = new Headers(headers)
  next.set(USER_ID_HEADER, user.id)
  next.set(USER_EMAIL_HEADER, user.email)
  if (user.name) {
    next.set(USER_NAME_HEADER, user.name)
  } else {
    next.delete(USER_NAME_HEADER)
  }
  return next
}

export function applyMembershipHeaders(
  headers: Headers,
  membership: RequestMembership
): Headers {
  const next = new Headers(headers)
  next.set(ORG_ID_HEADER, membership.organizationId)
  if (membership.memberId) {
    next.set(MEMBER_ID_HEADER, membership.memberId)
  } else {
    next.delete(MEMBER_ID_HEADER)
  }
  return next
}

/** Apply user + optional active org/member from a full session. */
export function applySessionHeaders(
  headers: Headers,
  session: Session
): Headers {
  let next = applyUserHeaders(headers, session.user)
  if (session.activeOrganizationId) {
    next = applyMembershipHeaders(next, {
      organizationId: session.activeOrganizationId,
      memberId: session.memberId,
    })
  } else {
    next.delete(ORG_ID_HEADER)
    next.delete(MEMBER_ID_HEADER)
  }
  if (session.isSuperAdmin) {
    next.set(SUPERADMIN_HEADER, "1")
  } else {
    next.delete(SUPERADMIN_HEADER)
  }
  return next
}

export function isSuperAdminRequest(headers: Headers): boolean {
  return headers.get(SUPERADMIN_HEADER) === "1"
}

export function parseUserFromHeaders(headers: Headers): RequestUser | null {
  const id = headers.get(USER_ID_HEADER)
  const email = headers.get(USER_EMAIL_HEADER)
  if (!id || !email) return null
  return {
    id,
    email,
    name: headers.get(USER_NAME_HEADER),
  }
}

export function parseMembershipFromHeaders(
  headers: Headers
): RequestMembership | null {
  const organizationId = headers.get(ORG_ID_HEADER)
  if (!organizationId) return null
  return {
    organizationId,
    memberId: headers.get(MEMBER_ID_HEADER),
  }
}
