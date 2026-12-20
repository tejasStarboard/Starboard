import { applySessionHeaders } from "@workspace/auth"
import type { ServerEnv } from "@workspace/config"
import { Hono, type Context } from "hono"

import type { ProxyManager } from "../managers/proxy.manager"
import type { SessionManager } from "../managers/session.manager"
import type { GatewayHonoEnv } from "../types"

export class ProxyController {
  constructor(
    private readonly manager: ProxyManager,
    private readonly sessionManager: SessionManager,
    private readonly env: ServerEnv
  ) {}

  routes(): Hono<GatewayHonoEnv> {
    const app = new Hono<GatewayHonoEnv>()

    const authBase = this.env.AUTH_SERVICE_URL ?? "http://localhost:5201"

    // Keep `/auth` — Better Auth's baseURL is `…/auth`, so the auth process
    // expects `/auth/get-session`, `/auth/sign-up/email`, etc.
    app.all("/auth/*", (c) =>
      this.manager.proxyTo(authBase, {
        method: c.req.method,
        headers: c.req.raw.headers,
        body: c.req.raw.body,
        url: c.req.url,
      })
    )

    // First-party org / session helpers on platform/auth (not Better Auth routes).
    app.all("/orgs", (c) =>
      this.manager.proxyTo(authBase, {
        method: c.req.method,
        headers: c.req.raw.headers,
        body: c.req.raw.body,
        url: c.req.url,
      })
    )
    app.all("/orgs/*", (c) =>
      this.manager.proxyTo(authBase, {
        method: c.req.method,
        headers: c.req.raw.headers,
        body: c.req.raw.body,
        url: c.req.url,
      })
    )
    app.all("/session", (c) =>
      this.manager.proxyTo(authBase, {
        method: c.req.method,
        headers: c.req.raw.headers,
        body: c.req.raw.body,
        url: c.req.url,
      })
    )
    app.all("/session/*", (c) =>
      this.manager.proxyTo(authBase, {
        method: c.req.method,
        headers: c.req.raw.headers,
        body: c.req.raw.body,
        url: c.req.url,
      })
    )
    app.all("/invites", (c) =>
      this.manager.proxyTo(authBase, {
        method: c.req.method,
        headers: c.req.raw.headers,
        body: c.req.raw.body,
        url: c.req.url,
      })
    )
    app.all("/invites/*", (c) =>
      this.manager.proxyTo(authBase, {
        method: c.req.method,
        headers: c.req.raw.headers,
        body: c.req.raw.body,
        url: c.req.url,
      })
    )
    // Platform-admin routes owned by auth (orgs list, impersonation, SA grants).
    // Gateway-local admin APIs stay under /api/v1/admin/{vault,audit,...}.
    for (const path of [
      "/api/v1/admin/orgs",
      "/api/v1/admin/orgs/*",
      "/api/v1/admin/superadmins",
      "/api/v1/admin/superadmins/*",
      "/api/v1/admin/impersonate",
      "/api/v1/admin/impersonate/*",
    ] as const) {
      app.all(path, (c) =>
        this.manager.proxyTo(authBase, {
          method: c.req.method,
          headers: c.req.raw.headers,
          body: c.req.raw.body,
          url: c.req.url,
        })
      )
    }

    app.all("/flags", (c) => this.proxyFlags(c))
    app.all("/flags/*", (c) => this.proxyFlags(c))

    this.mountAuthedService(app, "/api/v1/quotes", quotesServiceUrl())
    this.mountAuthedService(
      app,
      "/api/v1/bookings",
      process.env.BOOKINGS_SVC_SERVICE_URL ?? "http://localhost:5312"
    )
    this.mountAuthedService(
      app,
      "/api/v1/settings",
      process.env.SETTINGS_SVC_SERVICE_URL ?? "http://localhost:5301"
    )
    this.mountAuthedService(
      app,
      "/api/v1/rate-management",
      process.env.RATE_MANAGEMENT_SVC_SERVICE_URL ?? "http://localhost:5302"
    )

    this.mountAuthedService(
      app,
      "/api/v1/crm",
      process.env.CRM_SVC_SERVICE_URL ?? "http://localhost:5303"
    )

    this.mountAuthedService(
      app,
      "/api/v1/os",
      process.env.OS_SVC_SERVICE_URL ?? "http://localhost:5304"
    )

    this.mountAuthedService(
      app,
      "/api/v1/network",
      process.env.NETWORK_SVC_SERVICE_URL ?? "http://localhost:5305"
    )

    this.mountAuthedService(
      app,
      "/api/v1/billing",
      process.env.BILLING_SVC_SERVICE_URL ?? "http://localhost:5306"
    )

    this.mountAuthedService(
      app,
      "/api/v1/analytics",
      process.env.ANALYTICS_SVC_SERVICE_URL ?? "http://localhost:5307"
    )

    this.mountAuthedService(
      app,
      "/api/v1/public-api",
      process.env.PUBLIC_API_SVC_SERVICE_URL ?? "http://localhost:5308"
    )

    this.mountAuthedService(
      app,
      "/api/v1/companion",
      process.env.COMPANION_SVC_SERVICE_URL ?? "http://localhost:5309"
    )

    // MS Graph mail webhooks are unauthenticated (provider handshake + clientState).
    this.mountPublicService(
      app,
      "/api/v1/emails",
      process.env.EMAIL_SYNC_SVC_SERVICE_URL ?? "http://localhost:5310"
    )

    this.mountAuthedService(
      app,
      "/api/v1/geodata",
      process.env.GEODATA_SVC_SERVICE_URL ?? "http://localhost:5311"
    )

    // <turbo-gen:service-proxies>

    return app
  }

  private async proxyFlags(c: Context<GatewayHonoEnv>) {
    const session = await this.sessionManager.getSession(c.req.raw.headers)
    if (!session?.user) {
      return c.json({ error: "unauthorized" }, 401)
    }
    if (!session.isSuperAdmin || session.impersonating) {
      return c.json({ error: "forbidden" }, 403)
    }

    return this.manager.proxyTo(
      this.env.FEATURE_FLAGS_SERVICE_URL ?? "http://localhost:5202",
      {
        method: c.req.method,
        headers: applySessionHeaders(c.req.raw.headers, session),
        body: c.req.raw.body,
        url: c.req.url,
        stripPrefix: "/flags",
      }
    )
  }

  private mountAuthedService(
    app: Hono<GatewayHonoEnv>,
    mountPath: string,
    targetBaseUrl: string
  ) {
    app.all(`${mountPath}/*`, async (c) => {
      const session = await this.sessionManager.getSession(c.req.raw.headers)
      if (!session?.user) {
        return c.json({ error: "unauthorized" }, 401)
      }
      if (!session.activeOrganizationId) {
        return c.json({ error: "unauthorized" }, 401)
      }

      return this.manager.proxyTo(targetBaseUrl, {
        method: c.req.method,
        headers: applySessionHeaders(c.req.raw.headers, session),
        body: c.req.raw.body,
        url: c.req.url,
        stripPrefix: mountPath,
      })
    })
  }

  private mountPublicService(
    app: Hono<GatewayHonoEnv>,
    mountPath: string,
    targetBaseUrl: string
  ) {
    app.all(`${mountPath}/*`, async (c) => {
      return this.manager.proxyTo(targetBaseUrl, {
        method: c.req.method,
        headers: c.req.raw.headers,
        body: c.req.raw.body,
        url: c.req.url,
        stripPrefix: mountPath,
      })
    })
  }
}

function quotesServiceUrl(): string {
  if (process.env.QUOTES_SVC_SERVICE_URL) {
    return process.env.QUOTES_SVC_SERVICE_URL
  }
  if (process.env.PRODUCT === "pathology-lab") {
    return "http://localhost:5320"
  }
  return "http://localhost:5300"
}
