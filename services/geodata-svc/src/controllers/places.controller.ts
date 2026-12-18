import { Hono } from "hono"
import { z } from "zod"

import type { PlacesManager } from "../managers/places.manager"

const autocompleteQuery = z.object({
  input: z.string().min(1).max(200),
  types: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(20).optional(),
})

const detailsQuery = z.object({
  place_id: z.string().min(1).max(300),
})

const geocodeBody = z.object({
  address: z.string().min(1).max(500),
  countryHint: z.string().length(2).optional(),
})

export class PlacesController {
  constructor(private readonly manager: PlacesManager) {}

  routes(): Hono {
    const app = new Hono()

    app.get("/places/autocomplete", async (c) => {
      if (!this.manager.configured()) {
        return c.json({ error: "places_not_configured", predictions: [] }, 503)
      }
      const parsed = autocompleteQuery.safeParse(c.req.query())
      if (!parsed.success) {
        return c.json(
          { error: "invalid_query", details: parsed.error.flatten() },
          400
        )
      }
      try {
        const predictions = await this.manager.autocomplete({
          query: parsed.data.input,
          types: parsed.data.types,
          limit: parsed.data.limit,
        })
        return c.json({ predictions })
      } catch (err) {
        const message = err instanceof Error ? err.message : "places_error"
        return c.json({ error: message, predictions: [] }, 502)
      }
    })

    app.get("/places/details", async (c) => {
      if (!this.manager.configured()) {
        return c.json({ error: "places_not_configured" }, 503)
      }
      const parsed = detailsQuery.safeParse(c.req.query())
      if (!parsed.success) {
        return c.json(
          { error: "invalid_query", details: parsed.error.flatten() },
          400
        )
      }
      try {
        const address = await this.manager.placeDetails(parsed.data.place_id)
        if (!address) return c.json({ error: "not_found" }, 404)
        return c.json({ address })
      } catch (err) {
        const message = err instanceof Error ? err.message : "places_error"
        return c.json({ error: message }, 502)
      }
    })

    app.post("/places/geocode", async (c) => {
      if (!this.manager.configured()) {
        return c.json({ error: "places_not_configured", result: null }, 503)
      }
      const body = await c.req.json().catch(() => null)
      const parsed = geocodeBody.safeParse(body)
      if (!parsed.success) {
        return c.json(
          { error: "invalid_body", details: parsed.error.flatten() },
          400
        )
      }
      try {
        const result = await this.manager.geocode(parsed.data)
        if (!result) return c.json({ error: "not_found", result: null }, 404)
        return c.json({ result })
      } catch (err) {
        const message = err instanceof Error ? err.message : "places_error"
        return c.json({ error: message, result: null }, 502)
      }
    })

    return app
  }
}
