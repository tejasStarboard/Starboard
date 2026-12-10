import { InjectionToken } from "@workspace/module-kit"

export type Session = {
  user: {
    id: string
    email: string
    name?: string | null
  }
  activeOrganizationId: string | null
  memberId: string | null
  isSuperAdmin: boolean
  impersonating: boolean
  expiresAt?: Date
}

export type ActiveMembership = {
  organizationId: string
  memberId: string
}

export interface AuthPort {
  getSession(headers: Headers): Promise<Session | null>
  /**
   * Persist active org + member on the current session (adapter-specific storage).
   * Pass `null` to clear. Never call Better Auth session APIs from org routes —
   * go through this method so Auth0/Clerk adapters can swap in later.
   */
  setActiveMembership(
    headers: Headers,
    membership: ActiveMembership | null
  ): Promise<Session>
  handler: (request: Request) => Promise<Response> | Response
}

export const AuthToken = new InjectionToken<AuthPort>("AuthPort")
