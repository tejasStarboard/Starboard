import {
  parseMembershipFromHeaders,
  parseUserFromHeaders,
} from "@workspace/auth"
import { Hono } from "hono"

import type { MemberManager } from "../managers/member.manager"

export class MemberController {
  constructor(private readonly manager: MemberManager) {}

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

    return app
  }
}
