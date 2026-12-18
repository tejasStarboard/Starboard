import { Hono } from "hono"
import { z } from "zod"

import { AppError } from "../errors"
import type { ApiKeyStore } from "../lib/api-keys"
import type { SessionManager } from "../managers/session.manager"
import type { GatewayHonoEnv } from "../types"

const createSchema = z.object({
  tenantId: z.string().min(1),
  name: z.string().min(1).max(120).optional(),
})

export class AdminApiKeysController {
  constructor(
    private readonly keys: ApiKeyStore,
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

    app.get("/", async (c) => {
      const rawTenantId = c.req.query("tenantId")
      const tenantId = rawTenantId?.trim() ? rawTenantId.trim() : undefined
      const items = await this.keys.list(tenantId)
      return c.json({ items })
    })

    app.post("/", async (c) => {
      const body = createSchema.parse(await c.req.json())
      const created = await this.keys.create(body)
      return c.json(created, 201)
    })

    app.delete("/:id", async (c) => {
      const ok = await this.keys.revoke(c.req.param("id"))
      if (!ok) {
        throw new AppError({
          status: 404,
          code: "not_found",
          publicMessage: "API key not found",
        })
      }
      return c.json({ ok: true })
    })

    return app
  }
}
