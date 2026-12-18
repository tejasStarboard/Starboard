import type { BillingPort } from "@workspace/billing"
import { Hono } from "hono"

import { AppError } from "../errors"
import type { SessionManager } from "../managers/session.manager"
import type { GatewayHonoEnv } from "../types"

export class AdminBillingController {
  constructor(
    private readonly billing: BillingPort,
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

    app.get("/entitlements", async (c) => {
      const orgId = c.req.query("orgId")
      const customerId = c.req.query("customerId")
      if (!orgId && !customerId) {
        throw new AppError({
          status: 400,
          code: "invalid_argument",
          publicMessage: "orgId or customerId is required",
        })
      }
      const entitlements = await this.billing.getEntitlements({
        orgId: orgId ?? undefined,
        customerId: customerId ?? undefined,
      })
      return c.json(entitlements)
    })

    return app
  }
}
