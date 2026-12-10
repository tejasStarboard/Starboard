import { buildOpsSetCookie, parsePermissionsEtag } from "@workspace/auth"
import { Hono } from "hono"
import { z } from "zod"

import type { AuthManager } from "../managers/auth.manager"
import type { OrgManager } from "../managers/org.manager"
import type { OpsService } from "../services/ops.service"

const createOrgSchema = z.object({
  name: z.string().trim().min(1).max(120),
})

const activeOrgSchema = z.object({
  organizationId: z.string().uuid(),
})

export class OrgController {
  constructor(
    private readonly authManager: AuthManager,
    private readonly orgManager: OrgManager,
    private readonly ops: OpsService | null,
    private readonly secureCookies: boolean
  ) {}

  routes(): Hono {
    const app = new Hono()

    app.get("/orgs", async (c) => {
      const session = await this.authManager.getSession(c.req.raw.headers)
      if (!session?.user) {
        return c.json({ error: "unauthorized" }, 401)
      }
      if (session.isSuperAdmin) {
        const items = this.ops ? await this.ops.listOrgs() : []
        return c.json({
          items: items.map((o) => ({ ...o, memberId: "" })),
        })
      }
      const items = await this.orgManager.listForUser(session.user.id)
      return c.json({ items })
    })

    app.post("/orgs", async (c) => {
      const session = await this.authManager.getSession(c.req.raw.headers)
      if (!session?.user) {
        return c.json({ error: "unauthorized" }, 401)
      }
      if (session.isSuperAdmin) {
        return c.json({ error: "unauthorized" }, 401)
      }

      const body = createOrgSchema.parse(await c.req.json())
      const result = await this.orgManager.create(c.req.raw.headers, {
        name: body.name,
        userId: session.user.id,
      })
      return c.json(result, 201)
    })

    app.post("/session/active-organization", async (c) => {
      const session = await this.authManager.getSession(c.req.raw.headers)
      if (!session?.user) {
        return c.json({ error: "unauthorized" }, 401)
      }

      const body = activeOrgSchema.parse(await c.req.json())

      if (session.isSuperAdmin && this.ops) {
        try {
          const result = await this.ops.switchOrg(
            c.req.raw.headers,
            body.organizationId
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
      }

      try {
        const next = await this.orgManager.setActiveOrganization(
          c.req.raw.headers,
          {
            userId: session.user.id,
            organizationId: body.organizationId,
          }
        )
        return c.json({ session: next })
      } catch (err) {
        if (err instanceof Error && err.message === "forbidden") {
          return c.json({ error: "unauthorized" }, 401)
        }
        throw err
      }
    })

    app.get("/session/permissions", async (c) => {
      const session = await this.authManager.getSession(c.req.raw.headers)
      if (!session?.user) {
        return c.json({ error: "unauthorized" }, 401)
      }
      if (session.isSuperAdmin) {
        const etag = '"sa:*"'
        c.header("ETag", etag)
        c.header("Cache-Control", "private, no-cache")
        const inm = parsePermissionsEtag(c.req.header("if-none-match"))
        if (inm === etag) {
          return c.body(null, 304)
        }
        return c.json({ permissions: ["*"], version: 0, roleId: "sa" })
      }
      if (!session.activeOrganizationId) {
        return c.json({ permissions: [] as string[], version: 0, roleId: null })
      }

      const input = {
        userId: session.user.id,
        organizationId: session.activeOrganizationId,
        memberId: session.memberId,
      }

      const etag = await this.orgManager.getPermissionsEtag(input)
      if (!etag) {
        return c.json({ permissions: [] as string[], version: 0, roleId: null })
      }

      c.header("ETag", etag)
      c.header("Cache-Control", "private, no-cache")

      const inm = parsePermissionsEtag(c.req.header("if-none-match"))
      if (inm === etag) {
        return c.body(null, 304)
      }

      const snapshot = await this.orgManager.getPermissionsSnapshot(input)
      if (!snapshot) {
        return c.json({ permissions: [] as string[], version: 0, roleId: null })
      }

      return c.json({
        permissions: snapshot.permissions,
        version: snapshot.version,
        roleId: snapshot.roleId,
      })
    })

    return app
  }
}
