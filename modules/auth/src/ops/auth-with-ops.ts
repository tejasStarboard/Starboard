import type { ActiveMembership, AuthPort, Session } from "../port"
import {
  createOpsPayload,
  credentialsMatch,
  parseCookieHeader,
  readOpsCookie,
  sealOpsPayload,
  type OpsCookiePayload,
} from "./cookie"
import { asNormalSession, opsPayloadToSession } from "./session"

export type OpsAuthConfig = {
  secret: string
  email: string
  password: string
  /** Resolve impersonated user profile when cookie has impersonateUserId. */
  resolveUser?: (
    userId: string
  ) => Promise<{ id: string; email: string; name?: string | null } | null>
}

/**
 * Decorates an AuthPort: ops cookie wins for getSession; BA otherwise.
 * Cookie writes for SA mutations stay in HTTP controllers (Set-Cookie).
 */
export class AuthWithOpsPort implements AuthPort {
  constructor(
    private readonly inner: AuthPort,
    private readonly ops: OpsAuthConfig
  ) {}

  get handler() {
    return this.inner.handler
  }

  async getSession(headers: Headers): Promise<Session | null> {
    const payload = readOpsCookie(parseCookieHeader(headers), this.ops.secret)
    if (payload) {
      let impersonated: {
        id: string
        email: string
        name?: string | null
      } | null = null
      if (payload.impersonateUserId && this.ops.resolveUser) {
        impersonated = await this.ops.resolveUser(payload.impersonateUserId)
      }
      return opsPayloadToSession(payload, this.ops.email, impersonated)
    }

    const session = await this.inner.getSession(headers)
    return session ? asNormalSession(session) : null
  }

  async setActiveMembership(
    headers: Headers,
    membership: ActiveMembership | null
  ): Promise<Session> {
    const existing = readOpsCookie(parseCookieHeader(headers), this.ops.secret)
    if (existing) {
      // Controllers must seal+Set-Cookie; this returns the projected session only.
      const next: OpsCookiePayload = {
        ...existing,
        activeOrganizationId: membership?.organizationId ?? null,
        // Switching org clears impersonation unless memberId matches a later impersonate call.
        impersonateUserId: null,
        impersonateMemberId: membership?.memberId ?? null,
      }
      // memberId on SA without impersonation is not a real membership — keep null when clearing.
      if (!membership) {
        next.impersonateMemberId = null
      } else {
        // SA org switch without impersonation: org only, no member.
        next.impersonateMemberId = null
        next.impersonateUserId = null
      }
      return opsPayloadToSession(next, this.ops.email)
    }

    const session = await this.inner.setActiveMembership(headers, membership)
    return asNormalSession(session)
  }

  matchCredentials(email: string, password: string): boolean {
    return credentialsMatch({
      email,
      password,
      expectedEmail: this.ops.email,
      expectedPassword: this.ops.password,
    })
  }

  mintOpsCookie(partial?: Partial<OpsCookiePayload>): {
    payload: OpsCookiePayload
    sealed: string
    session: Session
  } {
    const payload = createOpsPayload(partial)
    const sealed = sealOpsPayload(payload, this.ops.secret)
    return {
      payload,
      sealed,
      session: opsPayloadToSession(payload, this.ops.email),
    }
  }

  readOpsPayload(headers: Headers): OpsCookiePayload | null {
    return readOpsCookie(parseCookieHeader(headers), this.ops.secret)
  }

  sealPayload(payload: OpsCookiePayload): string {
    return sealOpsPayload(payload, this.ops.secret)
  }

  get opsEmail(): string {
    return this.ops.email
  }
}
