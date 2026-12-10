import type {
  ActiveMembership,
  AuthPort,
  Session,
} from "@workspace/auth"

/** Domain wrapper around the auth port. */
export class AuthService {
  constructor(private readonly auth: AuthPort) {}

  handle(request: Request): Promise<Response> | Response {
    return this.auth.handler(request)
  }

  getSession(headers: Headers): Promise<Session | null> {
    return this.auth.getSession(headers)
  }

  setActiveMembership(
    headers: Headers,
    membership: ActiveMembership | null
  ): Promise<Session> {
    return this.auth.setActiveMembership(headers, membership)
  }
}
