import { buildSuperadminSessionCookies } from "@workspace/auth"
import { Hono } from "hono"
import { z } from "zod"

import type { AdminService } from "../services/admin.service"

const createOrgSchema = z.object({
  name: z.string().trim().min(1).max(120),
})

const impersonateSchema = z.object({
  organizationId: z.string().uuid(),
  memberId: z.string().uuid(),
})

const grantSchema = z.object({
  email: z.string().email(),
})

const revokeSchema = z
  .object({
    userId: z.string().min(1).optional(),
    email: z.string().email().optional(),
  })
  .refine((value) => Boolean(value.userId || value.email), {
    message: "userId or email required",
  })

export class AdminController {
  constructor(
    private readonly admin: AdminService,
    private readonly resolveUser: (
      userId: string
    ) => Promise<{ id: string; email: string; name?: string | null } | null>,
    private readonly secureCookies: boolean
  ) {}

  routes(): Hono {
    const app = new Hono()

    app.get("/api/v1/admin/orgs", async (c) => {
      try {
        await this.admin.requireSuperAdmin(c.req.raw.headers)
      } catch {
        return c.json({ error: "unauthorized" }, 401)
      }
      const items = await this.admin.listOrgs()
      return c.json({ items })
    })

    app.post("/api/v1/admin/orgs", async (c) => {
      try {
        const body = createOrgSchema.parse(await c.req.json())
        const org = await this.admin.createOrg(c.req.raw.headers, body.name)
        return c.json({ organization: org }, 201)
      } catch (err) {
        if (err instanceof z.ZodError) {
          return c.json({ error: "invalid_argument" }, 400)
        }
        if (err instanceof Error && err.message === "unauthorized") {
          return c.json({ error: "unauthorized" }, 401)
        }
        throw err
      }
    })

    app.get("/api/v1/admin/orgs/:orgId", async (c) => {
      try {
        await this.admin.requireSuperAdmin(c.req.raw.headers)
      } catch {
        return c.json({ error: "unauthorized" }, 401)
      }
      const org = await this.admin.getOrg(c.req.param("orgId"))
      if (!org) return c.json({ error: "not_found" }, 404)
      return c.json(org)
    })

    app.get("/api/v1/admin/orgs/:orgId/members", async (c) => {
      try {
        await this.admin.requireSuperAdmin(c.req.raw.headers)
      } catch {
        return c.json({ error: "unauthorized" }, 401)
      }
      const orgId = c.req.param("orgId")
      const items = await this.admin.listMembers(orgId)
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

    app.get("/api/v1/admin/superadmins", async (c) => {
      try {
        await this.admin.requireSuperAdmin(c.req.raw.headers)
      } catch {
        return c.json({ error: "unauthorized" }, 401)
      }
      const items = await this.admin.listSuperadmins()
      return c.json({ items })
    })

    app.post("/api/v1/admin/superadmins/grant", async (c) => {
      try {
        const body = grantSchema.parse(await c.req.json())
        const item = await this.admin.grantSuperadmin(
          c.req.raw.headers,
          body.email
        )
        return c.json({ item })
      } catch (err) {
        if (err instanceof z.ZodError) {
          return c.json({ error: "invalid_argument" }, 400)
        }
        if (err instanceof Error) {
          if (err.message === "unauthorized") {
            return c.json({ error: "unauthorized" }, 401)
          }
          if (err.message === "not_found") {
            return c.json({ error: "not_found" }, 404)
          }
          if (err.message === "invalid_argument") {
            return c.json({ error: "invalid_argument" }, 400)
          }
        }
        throw err
      }
    })

    app.post("/api/v1/admin/superadmins/revoke", async (c) => {
      try {
        const body = revokeSchema.parse(await c.req.json())
        const item = await this.admin.revokeSuperadmin(c.req.raw.headers, body)
        return c.json({ item })
      } catch (err) {
        if (err instanceof z.ZodError) {
          return c.json({ error: "invalid_argument" }, 400)
        }
        if (err instanceof Error) {
          if (err.message === "unauthorized") {
            return c.json({ error: "unauthorized" }, 401)
          }
          if (err.message === "not_found") {
            return c.json({ error: "not_found" }, 404)
          }
          if (err.message === "failed_precondition") {
            return c.json({ error: "cannot_revoke_self" }, 409)
          }
          if (err.message === "invalid_argument") {
            return c.json({ error: "invalid_argument" }, 400)
          }
        }
        throw err
      }
    })

    app.post("/api/v1/admin/impersonate", async (c) => {
      try {
        const body = impersonateSchema.parse(await c.req.json())
        const result = await this.admin.startImpersonate(
          c.req.raw.headers,
          body,
          this.resolveUser
        )
        for (const cookie of buildSuperadminSessionCookies(result.sealed, {
          secure: this.secureCookies,
        })) {
          c.header("Set-Cookie", cookie, { append: true })
        }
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

    app.post("/api/v1/admin/impersonate/stop", async (c) => {
      try {
        const result = await this.admin.stopImpersonate(c.req.raw.headers)
        for (const cookie of buildSuperadminSessionCookies(result.sealed, {
          secure: this.secureCookies,
        })) {
          c.header("Set-Cookie", cookie, { append: true })
        }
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
