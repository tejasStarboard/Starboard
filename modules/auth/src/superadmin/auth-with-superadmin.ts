import type { ActiveMembership, AuthPort, Session } from "../port"
import {
  createSuperadminPayload,
  credentialsMatch,
  parseCookieHeader,
  readSuperadminCookie,
  sealSuperadminPayload,
  type SuperadminCookiePayload,
} from "./cookie"
import { asNormalSession, superadminPayloadToSession } from "./session"

export type SuperadminAuthConfig = {
  secret: string
  email: string
  /** Break-glass password; omit to disable elevated email/password login. */
  password?: string
  /** Resolve impersonated user profile when cookie has impersonateUserId. */
  resolveUser?: (
    userId: string
  ) => Promise<{ id: string; email: string; name?: string | null } | null>
}

/**
 * Decorates an AuthPort: admin cookie wins for getSession; BA otherwise.
 * Cookie writes for superadmin mutations stay in HTTP controllers (Set-Cookie).
 */
export class AuthWithSuperadminPort implements AuthPort {
  constructor(
    private readonly inner: AuthPort,
    private readonly admin: SuperadminAuthConfig
  ) {}

  get handler() {
    return this.inner.handler
  }

  async getSession(headers: Headers): Promise<Session | null> {
    const payload = readSuperadminCookie(
      parseCookieHeader(headers),
      this.admin.secret
    )
    if (payload) {
      let impersonated: {
        id: string
        email: string
        name?: string | null
      } | null = null
      if (payload.impersonateUserId && this.admin.resolveUser) {
        impersonated = await this.admin.resolveUser(payload.impersonateUserId)
      }
      const actorEmail = payload.actorEmail?.trim() || this.admin.email
      return superadminPayloadToSession(payload, actorEmail, impersonated)
    }

    const session = await this.inner.getSession(headers)
    return session ? asNormalSession(session) : null
  }

  async setActiveMembership(
    headers: Headers,
    membership: ActiveMembership | null
  ): Promise<Session> {
    const existing = readSuperadminCookie(
      parseCookieHeader(headers),
      this.admin.secret
    )
    if (existing) {
      const next: SuperadminCookiePayload = {
        ...existing,
        activeOrganizationId: membership?.organizationId ?? null,
        impersonateUserId: null,
        impersonateMemberId: membership?.memberId ?? null,
      }
      if (!membership) {
        next.impersonateMemberId = null
      } else {
        next.impersonateMemberId = null
        next.impersonateUserId = null
      }
      const actorEmail = next.actorEmail?.trim() || this.admin.email
      return superadminPayloadToSession(next, actorEmail)
    }

    const session = await this.inner.setActiveMembership(headers, membership)
    return asNormalSession(session)
  }

  matchCredentials(email: string, password: string): boolean {
    if (!this.admin.password) return false
    return credentialsMatch({
      email,
      password,
      expectedEmail: this.admin.email,
      expectedPassword: this.admin.password,
    })
  }

  mintAdminCookie(partial?: Partial<SuperadminCookiePayload>): {
    payload: SuperadminCookiePayload
    sealed: string
    session: Session
  } {
    const payload = createSuperadminPayload({
      ...partial,
      actorEmail: partial?.actorEmail ?? this.admin.email,
    })
    const sealed = sealSuperadminPayload(payload, this.admin.secret)
    const actorEmail = payload.actorEmail?.trim() || this.admin.email
    return {
      payload,
      sealed,
      session: superadminPayloadToSession(payload, actorEmail),
    }
  }

  readAdminPayload(headers: Headers): SuperadminCookiePayload | null {
    return readSuperadminCookie(parseCookieHeader(headers), this.admin.secret)
  }

  sealPayload(payload: SuperadminCookiePayload): string {
    return sealSuperadminPayload(payload, this.admin.secret)
  }

  get adminEmail(): string {
    return this.admin.email
  }
}
