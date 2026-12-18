import type { AuditPort } from "@workspace/audit"
import { Hono } from "hono"

import { AppError } from "../errors"
import type { SessionManager } from "../managers/session.manager"
import type { GatewayHonoEnv } from "../types"

export class AdminAuditController {
  constructor(
    private readonly audit: AuditPort,
    private readonly sessions: SessionManager
  ) {}

  routes(): Hono<GatewayHonoEnv> {
    const app = new Hono<GatewayHonoEnv>()

    app.use("*", async (c, next) => {
      const session = await this.sessions.getSession(c.req.raw.headers)
      if (!session?.isSuperAdmin) {
        throw new AppError({
          status: 401,
          code: "unauthorized",
          publicMessage: "Superadmin session required",
        })
      }
      await next()
    })

    app.get("/filters", async (c) => {
      if (!this.audit.facets) {
        throw new AppError({
          status: 501,
          code: "not_implemented",
          publicMessage: "Audit filters are not available for this provider",
        })
      }
      return c.json(await this.audit.facets())
    })

    app.get("/", async (c) => {
      if (!this.audit.list) {
        throw new AppError({
          status: 501,
          code: "not_implemented",
          publicMessage: "Audit list is not available for this provider",
        })
      }
      const fromRaw = c.req.query("from")
      const toRaw = c.req.query("to")
      const result = await this.audit.list({
        limit: c.req.query("limit") ? Number(c.req.query("limit")) : undefined,
        cursor: c.req.query("cursor") ?? undefined,
        action: c.req.query("action") ?? undefined,
        actor: c.req.query("actor") ?? undefined,
        from: fromRaw ? new Date(fromRaw) : undefined,
        to: toRaw ? new Date(toRaw) : undefined,
      })
      return c.json(result)
    })

    return app
  }
}
