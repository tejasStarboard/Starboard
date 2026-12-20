import type { ActiveMembership, AuthPort, Session } from "@workspace/auth"

/** Domain wrapper around the auth port. */
export class AuthService {
  constructor(
    private readonly auth: AuthPort,
    private readonly bindTenant?: (
      headers: Headers,
      session: Session
    ) => Promise<Session>
  ) {}

  handle(request: Request): Promise<Response> | Response {
    return this.auth.handler(request)
  }

  async getSession(headers: Headers): Promise<Session | null> {
    const session = await this.auth.getSession(headers)
    if (!session || !this.bindTenant) return session
    return this.bindTenant(headers, session)
  }

  setActiveMembership(
    headers: Headers,
    membership: ActiveMembership | null
  ): Promise<Session> {
    return this.auth.setActiveMembership(headers, membership)
  }
}
