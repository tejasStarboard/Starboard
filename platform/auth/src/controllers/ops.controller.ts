import { buildOpsSetCookie } from "@workspace/auth"
import { Hono } from "hono"
import { z } from "zod"

import type { OpsService } from "../services/ops.service"

const impersonateSchema = z.object({
  organizationId: z.string().uuid(),
  memberId: z.string().uuid(),
})

export class OpsController {
  constructor(
    private readonly ops: OpsService,
    private readonly resolveUser: (
      userId: string
    ) => Promise<{ id: string; email: string; name?: string | null } | null>,
    private readonly secureCookies: boolean
  ) {}

  routes(): Hono {
    const app = new Hono()

    app.get("/ops/orgs", async (c) => {
      try {
        this.ops.requireOps(c.req.raw.headers)
      } catch {
        return c.json({ error: "unauthorized" }, 401)
      }
      const items = await this.ops.listOrgs()
      return c.json({ items })
    })

    app.get("/ops/orgs/:orgId/members", async (c) => {
      try {
        this.ops.requireOps(c.req.raw.headers)
      } catch {
        return c.json({ error: "unauthorized" }, 401)
      }
      const orgId = c.req.param("orgId")
      const items = await this.ops.listMembers(orgId)
      const enriched = await Promise.all(
        items.map(async (item) => {
          const user = await this.resolveUser(item.userId)
          return {
            ...item,
            email: user?.email ?? null,
            name: user?.name ?? null,
          }
        })
      )
      return c.json({ items: enriched })
    })

    app.post("/ops/impersonate", async (c) => {
      try {
        const body = impersonateSchema.parse(await c.req.json())
        const result = await this.ops.startImpersonate(
          c.req.raw.headers,
          body,
          this.resolveUser
        )
        c.header(
          "Set-Cookie",
          buildOpsSetCookie(result.sealed, { secure: this.secureCookies })
        )
        return c.json({ session: result.session })
      } catch (err) {
        if (
          err instanceof Error &&
          (err.message === "unauthorized" || err.message === "not_found")
        ) {
          return c.json({ error: "unauthorized" }, 401)
        }
        throw err
      }
    })

    app.post("/ops/impersonate/stop", async (c) => {
      try {
        const result = await this.ops.stopImpersonate(c.req.raw.headers)
        c.header(
          "Set-Cookie",
          buildOpsSetCookie(result.sealed, { secure: this.secureCookies })
        )
        return c.json({ session: result.session })
      } catch (err) {
        if (err instanceof Error && err.message === "unauthorized") {
          return c.json({ error: "unauthorized" }, 401)
        }
        throw err
      }
    })

    return app
  }
}
