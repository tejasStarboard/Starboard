import type { Session } from "@workspace/auth"

import type { SessionService } from "../services/session.service"

export class SessionManager {
  constructor(private readonly sessionService: SessionService) {}

  getSession(headers: Headers): Promise<Session | null> {
    return this.sessionService.getSession(headers)
  }
}
