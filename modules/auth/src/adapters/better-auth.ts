import { betterAuth, type BetterAuthOptions } from "better-auth"
import { memoryAdapter } from "better-auth/adapters/memory"

import type { ActiveMembership, AuthPort, Session } from "../port"

export type BetterAuthAdapterOptions = {
  secret: string
  /**
   * Public browser-facing auth base (e.g. http://localhost:5200/auth).
   * When this URL includes a path, Better Auth uses that path as the route
   * prefix and ignores `basePath`.
   */
  baseURL: string
  /** Origins allowed to call auth (shell + remotes). */
  trustedOrigins?: string[]
  /**
   * Path prefix when `baseURL` is origin-only. Prefer putting `/auth` on
   * `baseURL` instead so gateway can forward `/auth/*` unchanged.
   */
  basePath?: string
  /**
   * Better Auth database adapter. Prefer Drizzle + Postgres from the
   * composition root (`platform/auth`). Omitting falls back to memory.
   */
  database?: BetterAuthOptions["database"]
}

/**
 * Explicit in-memory store for tests / offline scaffolds.
 * Production and local compose should pass a Drizzle Postgres adapter.
 */
function createMemoryDatabase(): BetterAuthOptions["database"] {
  return memoryAdapter({
    user: [],
    session: [],
    account: [],
    verification: [],
  })
}

function mapSession(session: {
  user: {
    id: string
    email: string
    name?: string | null
    isSuperAdmin?: boolean | null
  }
  session?: {
    expiresAt?: Date | string
    activeOrganizationId?: string | null
    memberId?: string | null
  } | null
}): Session {
  const raw = session.session as
    | {
        expiresAt?: Date | string
        activeOrganizationId?: string | null
        memberId?: string | null
      }
    | null
    | undefined

  return {
    user: {
      id: session.user.id,
      email: session.user.email,
      name: session.user.name,
    },
    activeOrganizationId: raw?.activeOrganizationId ?? null,
    memberId: raw?.memberId ?? null,
    isSuperAdmin: Boolean(session.user.isSuperAdmin),
    impersonating: false,
    expiresAt: raw?.expiresAt ? new Date(raw.expiresAt) : undefined,
  }
}

export class BetterAuthAdapter implements AuthPort {
  readonly #handler: AuthPort["handler"]
  readonly #getSession: AuthPort["getSession"]
  readonly #setActiveMembership: AuthPort["setActiveMembership"]

  constructor(options: BetterAuthAdapterOptions) {
    const auth = betterAuth({
      secret: options.secret,
      baseURL: options.baseURL,
      // Only applied when baseURL has no path; otherwise Better Auth keeps
      // the path from baseURL (e.g. `/auth` from `http://localhost:5200/auth`).
      ...(options.basePath !== undefined ? { basePath: options.basePath } : {}),
      trustedOrigins: options.trustedOrigins,
      emailAndPassword: {
        enabled: true,
      },
      database: options.database ?? createMemoryDatabase(),
      user: {
        additionalFields: {
          isSuperAdmin: {
            type: "boolean",
            required: false,
            defaultValue: false,
            // Server-only via admin grant/revoke + boot allowlist sync.
            input: false,
          },
        },
      },
      session: {
        cookieCache: {
          enabled: true,
          maxAge: 60,
          strategy: "compact",
        },
        additionalFields: {
          activeOrganizationId: {
            type: "string",
            required: false,
            // Server-only via AuthPort.setActiveMembership (internalAdapter).
            input: false,
          },
          memberId: {
            type: "string",
            required: false,
            input: false,
          },
        },
      },
    })

    this.#handler = (request) => auth.handler(request)

    this.#getSession = async (headers) => {
      const cached = await auth.api.getSession({ headers })
      if (!cached?.user) return null

      const unbound = !cached.session?.activeOrganizationId
      const superadmin = Boolean(cached.user.isSuperAdmin)
      if (!superadmin && !unbound) {
        return mapSession(cached)
      }

      // Superadmin grant/revoke and unbound tenant bind must see the DB.
      const fresh = await auth.api.getSession({
        headers,
        query: { disableCookieCache: true },
      })
      if (!fresh?.user) return null
      return mapSession(fresh)
    }

    this.#setActiveMembership = async (headers, membership) => {
      const current = await auth.api.getSession({
        headers,
        query: { disableCookieCache: true },
      })
      if (!current?.user || !current.session?.token) {
        throw new Error("unauthorized")
      }

      const ctx = await auth.$context
      const updated = await ctx.internalAdapter.updateSession(
        current.session.token,
        {
          activeOrganizationId: membership?.organizationId ?? null,
          memberId: membership?.memberId ?? null,
          updatedAt: new Date(),
        }
      )

      if (!updated) {
        throw new Error("failed to update session")
      }

      return mapSession({
        user: current.user,
        session: {
          ...current.session,
          ...updated,
          activeOrganizationId:
            (updated as { activeOrganizationId?: string | null })
              .activeOrganizationId ??
            membership?.organizationId ??
            null,
          memberId:
            (updated as { memberId?: string | null }).memberId ??
            membership?.memberId ??
            null,
        },
      })
    }
  }

  handler = (request: Request): Promise<Response> | Response => {
    return this.#handler(request)
  }

  getSession(headers: Headers): Promise<Session | null> {
    return this.#getSession(headers)
  }

  setActiveMembership(
    headers: Headers,
    membership: ActiveMembership | null
  ): Promise<Session> {
    return this.#setActiveMembership(headers, membership)
  }
}
