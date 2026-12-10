import { applySessionHeaders } from "@workspace/auth"
import type { ServerEnv } from "@workspace/config"
import { Hono } from "hono"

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
    app.all("/ops", (c) =>
      this.manager.proxyTo(authBase, {
        method: c.req.method,
        headers: c.req.raw.headers,
        body: c.req.raw.body,
        url: c.req.url,
      })
    )
    app.all("/ops/*", (c) =>
      this.manager.proxyTo(authBase, {
        method: c.req.method,
        headers: c.req.raw.headers,
        body: c.req.raw.body,
        url: c.req.url,
      })
    )

    app.all("/flags/*", (c) =>
      this.manager.proxyTo(
        this.env.FEATURE_FLAGS_SERVICE_URL ?? "http://localhost:5202",
        {
          method: c.req.method,
          headers: c.req.raw.headers,
          body: c.req.raw.body,
          url: c.req.url,
          stripPrefix: "/flags",
        }
      )
    )

    this.mountAuthedService(
      app,
      "/api/v1/quotes",
      process.env.QUOTES_SVC_SERVICE_URL ?? "http://localhost:5300"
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

    // <turbo-gen:service-proxies>

    return app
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
}
