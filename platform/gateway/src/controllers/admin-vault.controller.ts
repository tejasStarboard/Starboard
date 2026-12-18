import type { AuditPort } from "@workspace/audit"
import type { VaultPort } from "@workspace/vault"
import { Hono } from "hono"
import { z } from "zod"

import { AppError } from "../errors"
import type { SessionManager } from "../managers/session.manager"
import type { GatewayHonoEnv } from "../types"

const setSchema = z.object({
  path: z.string().min(1),
  value: z.string().min(1),
})

export class AdminVaultController {
  constructor(
    private readonly vault: VaultPort,
    private readonly sessions: SessionManager,
    private readonly audit: AuditPort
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
      c.set("session", session)
      await next()
    })

    app.get("/", async (c) => {
      const prefix = c.req.query("prefix") ?? undefined
      const paths = await this.vault.listSecrets(prefix)
      return c.json({ paths })
    })

    app.get("/value", async (c) => {
      const path = c.req.query("path")
      if (!path) {
        throw new AppError({
          status: 400,
          code: "invalid_argument",
          publicMessage: "path is required",
        })
      }
      const value = await this.vault.getSecret(path)
      const session = c.get("session")!
      await this.audit.record({
        actor: `sa:${session.user.email}`,
        action: "vault.secret.read",
        resource: path,
      })
      return c.json({ path, value })
    })

    app.put("/", async (c) => {
      const body = setSchema.parse(await c.req.json())
      await this.vault.setSecret(body.path, body.value)
      const session = c.get("session")!
      await this.audit.record({
        actor: `sa:${session.user.email}`,
        action: "vault.secret.set",
        resource: body.path,
      })
      return c.json({ ok: true })
    })

    app.delete("/", async (c) => {
      const path = c.req.query("path")
      if (!path) {
        throw new AppError({
          status: 400,
          code: "invalid_argument",
          publicMessage: "path is required",
        })
      }
      await this.vault.deleteSecret(path)
      const session = c.get("session")!
      await this.audit.record({
        actor: `sa:${session.user.email}`,
        action: "vault.secret.delete",
        resource: path,
      })
      return c.json({ ok: true })
    })

    return app
  }
}
