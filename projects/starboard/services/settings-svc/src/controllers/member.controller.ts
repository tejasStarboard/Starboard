import {
  hasPermission,
  parseMembershipFromHeaders,
  parseUserFromHeaders,
  type PermissionChecker,
} from "@workspace/auth"
import { Hono, type MiddlewareHandler } from "hono"
import { z } from "zod"

import type { MemberManager } from "../managers/member.manager"
import { MemberServiceError } from "../services/member.service"

const updateRoleSchema = z.object({
  roleId: z.string().uuid(),
})

function statusFor(error: MemberServiceError): 400 | 404 | 409 {
  if (error.code === "not_found") return 404
  if (error.code === "invalid_role") return 400
  return 409
}

export class MemberController {
  constructor(
    private readonly manager: MemberManager,
    private readonly permissions: PermissionChecker | null
  ) {}

  routes(): Hono {
    const app = new Hono()

    app.get("/members", async (c) => {
      const user = parseUserFromHeaders(c.req.raw.headers)
      const membership = parseMembershipFromHeaders(c.req.raw.headers)
      if (!user) {
        return c.json({ error: "unauthorized" }, 401)
      }
      if (!membership) {
        return c.json(
          { error: "no_organization", message: "Select an organization" },
          400
        )
      }

      const members = await this.manager.listMembers(membership.organizationId)
      return c.json({ members })
    })

    const manage: MiddlewareHandler = this.permissions
      ? hasPermission(this.permissions, "members:manage")
      : async (c) => c.json({ error: "unauthorized" }, 401)

    app.get("/roles", manage, async (c) => {
      const user = parseUserFromHeaders(c.req.raw.headers)
      const membership = parseMembershipFromHeaders(c.req.raw.headers)
      if (!user) {
        return c.json({ error: "unauthorized" }, 401)
      }
      if (!membership) {
        return c.json(
          { error: "no_organization", message: "Select an organization" },
          400
        )
      }

      const roles = await this.manager.listRoles(membership.organizationId)
      return c.json({ roles })
    })

    app.get("/members/:memberId", async (c) => {
      const user = parseUserFromHeaders(c.req.raw.headers)
      const membership = parseMembershipFromHeaders(c.req.raw.headers)
      if (!user) {
        return c.json({ error: "unauthorized" }, 401)
      }
      if (!membership) {
        return c.json(
          { error: "no_organization", message: "Select an organization" },
          400
        )
      }

      try {
        const member = await this.manager.getMember(
          membership.organizationId,
          c.req.param("memberId")
        )
        return c.json({ member })
      } catch (err) {
        if (err instanceof MemberServiceError) {
          return c.json(
            { error: err.code, message: err.message },
            statusFor(err)
          )
        }
        throw err
      }
    })

    app.patch("/members/:memberId", manage, async (c) => {
      const user = parseUserFromHeaders(c.req.raw.headers)
      const membership = parseMembershipFromHeaders(c.req.raw.headers)
      if (!user) {
        return c.json({ error: "unauthorized" }, 401)
      }
      if (!membership) {
        return c.json(
          { error: "no_organization", message: "Select an organization" },
          400
        )
      }

      const body = updateRoleSchema.parse(await c.req.json())
      try {
        const member = await this.manager.updateMemberRole({
          organizationId: membership.organizationId,
          memberId: c.req.param("memberId"),
          roleId: body.roleId,
        })
        return c.json({ member })
      } catch (err) {
        if (err instanceof MemberServiceError) {
          return c.json(
            { error: err.code, message: err.message },
            statusFor(err)
          )
        }
        throw err
      }
    })

    app.delete("/members/:memberId", manage, async (c) => {
      const user = parseUserFromHeaders(c.req.raw.headers)
      const membership = parseMembershipFromHeaders(c.req.raw.headers)
      if (!user) {
        return c.json({ error: "unauthorized" }, 401)
      }
      if (!membership) {
        return c.json(
          { error: "no_organization", message: "Select an organization" },
          400
        )
      }

      try {
        await this.manager.removeMember({
          organizationId: membership.organizationId,
          memberId: c.req.param("memberId"),
          actorUserId: user.id,
        })
        return c.json({ ok: true })
      } catch (err) {
        if (err instanceof MemberServiceError) {
          return c.json(
            { error: err.code, message: err.message },
            statusFor(err)
          )
        }
        throw err
      }
    })

    return app
  }
}
