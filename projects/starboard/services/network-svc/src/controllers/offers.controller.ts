import {
  parseMembershipFromHeaders,
  parseUserFromHeaders,
} from "@workspace/auth"
import { Hono } from "hono"
import { z } from "zod"

import type { OffersManager } from "../managers/offers.manager"

const searchSchema = z.object({
  origin: z.string().trim().optional(),
  destination: z.string().trim().optional(),
})

export class OffersController {
  constructor(private readonly manager: OffersManager) {}

  routes(): Hono {
    const app = new Hono()

    app.post("/offers/search", async (c) => {
      const user = parseUserFromHeaders(c.req.raw.headers)
      const membership = parseMembershipFromHeaders(c.req.raw.headers)
      if (!user) return c.json({ error: "unauthorized" }, 401)
      if (!membership) return c.json({ error: "no_organization" }, 400)

      const body = searchSchema.parse(await c.req.json().catch(() => ({})))
      const items = await this.manager.search({
        origin: body.origin ?? null,
        destination: body.destination ?? null,
      })
      return c.json({ items })
    })

    return app
  }
}
