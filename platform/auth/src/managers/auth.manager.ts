import type { ActiveMembership, Session } from "@workspace/auth"

import type { AuthService } from "../services/auth.service"

export class AuthManager {
  constructor(private readonly authService: AuthService) {}

  handleAuthRequest(request: Request): Promise<Response> | Response {
    return this.authService.handle(request)
  }

  getSession(headers: Headers): Promise<Session | null> {
    return this.authService.getSession(headers)
  }

  setActiveMembership(
    headers: Headers,
    membership: ActiveMembership | null
  ): Promise<Session> {
    return this.authService.setActiveMembership(headers, membership)
  }
}
