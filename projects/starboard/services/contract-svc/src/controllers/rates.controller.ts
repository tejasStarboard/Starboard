import {
  hasPermission,
  parseMembershipFromHeaders,
  type PermissionChecker,
} from "@workspace/auth"
import { Hono } from "hono"
import { z } from "zod"

import type { RatesManager } from "../managers/rates.manager"

const searchSchema = z.object({
  origin: z.string().trim().optional(),
  destination: z.string().trim().optional(),
})

export class RatesController {
  constructor(
    private readonly manager: RatesManager,
    private readonly permissions: PermissionChecker
  ) {}

  routes(): Hono {
    const app = new Hono()

    app.get(
      "/rates",
      hasPermission(this.permissions, "quotes:read"),
      async (c) => {
        const membership = parseMembershipFromHeaders(c.req.raw.headers)
        if (!membership) return c.json({ error: "no_organization" }, 400)
        const items = await this.manager.listRates(membership.organizationId, {
          q: c.req.query("q") ?? undefined,
          origin: c.req.query("origin") ?? undefined,
          destination: c.req.query("destination") ?? undefined,
          mode: c.req.query("mode") ?? undefined,
          carrier: c.req.query("carrier") ?? undefined,
          equipment: c.req.query("equipment") ?? undefined,
        })
        return c.json({ items })
      }
    )

    app.post(
      "/rates/search",
      hasPermission(this.permissions, "quotes:read"),
      async (c) => {
        const membership = parseMembershipFromHeaders(c.req.raw.headers)
        if (!membership) return c.json({ error: "no_organization" }, 400)
        const body = searchSchema.parse(await c.req.json().catch(() => ({})))
        const items = await this.manager.search(membership.organizationId, {
          origin: body.origin ?? null,
          destination: body.destination ?? null,
        })
        return c.json({ items })
      }
    )

    return app
  }
}
