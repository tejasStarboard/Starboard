import {
  parseMembershipFromHeaders,
  parseUserFromHeaders,
} from "@workspace/auth"
import { Hono } from "hono"
import { z } from "zod"

import type { RatesManager } from "../managers/rates.manager"

const searchSchema = z.object({
  origin: z.string().trim().optional(),
  destination: z.string().trim().optional(),
})

export class RatesController {
  constructor(private readonly manager: RatesManager) {}

  routes(): Hono {
    const app = new Hono()

    app.post("/rates/search", async (c) => {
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
