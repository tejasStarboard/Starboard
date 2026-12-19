import { Hono } from "hono"
import { z } from "zod"

import type { LocationManager } from "../managers/location.manager"

const searchQuery = z.object({
  q: z.string().max(200).optional().default(""),
  kinds: z.string().optional(),
  countryCode: z.string().length(2).optional(),
  limit: z.coerce.number().int().min(1).max(50).optional(),
})

const resolveBody = z.object({
  text: z.string().min(1).max(500),
  countryHint: z.string().length(2).optional(),
  preferKinds: z.array(z.string()).optional(),
  limit: z.number().int().min(1).max(50).optional(),
})

const gatewaysBody = z.object({
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
  kinds: z.array(z.string()).optional(),
  countryCode: z.string().length(2).optional(),
  radiusKm: z.number().min(1).max(2000).optional(),
  limit: z.number().int().min(1).max(50).optional(),
})

export class LocationController {
  constructor(private readonly manager: LocationManager) {}

  routes(): Hono {
    const app = new Hono()

    app.get("/locations/search", async (c) => {
      const parsed = searchQuery.safeParse(c.req.query())
      if (!parsed.success) {
        return c.json(
          { error: "invalid_query", details: parsed.error.flatten() },
          400
        )
      }
      const kinds = parsed.data.kinds
        ?.split(",")
        .map((k) => k.trim())
        .filter(Boolean)
      const hits = await this.manager.search({
        q: parsed.data.q,
        kinds,
        countryCode: parsed.data.countryCode,
        limit: parsed.data.limit,
      })
      return c.json({ hits })
    })

    app.post("/locations/resolve", async (c) => {
      const body = await c.req.json().catch(() => null)
      const parsed = resolveBody.safeParse(body)
      if (!parsed.success) {
        return c.json(
          { error: "invalid_body", details: parsed.error.flatten() },
          400
        )
      }
      const candidates = await this.manager.resolve(parsed.data)
      return c.json({ candidates })
    })

    app.post("/locations/gateways", async (c) => {
      const body = await c.req.json().catch(() => null)
      const parsed = gatewaysBody.safeParse(body)
      if (!parsed.success) {
        return c.json(
          { error: "invalid_body", details: parsed.error.flatten() },
          400
        )
      }
      const gateways = await this.manager.gateways(parsed.data)
      return c.json({ gateways })
    })

    app.get("/locations/:code", async (c) => {
      const code = c.req.param("code")
      const hit = await this.manager.getByCode(code)
      if (!hit) return c.json({ error: "not_found" }, 404)
      return c.json({ location: hit })
    })

    return app
  }
}
