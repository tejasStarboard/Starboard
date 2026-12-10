import { Hono } from "hono"
import { z } from "zod"

import {
  FlagKeyMismatchError,
  type FlagsManager,
} from "../managers/flags.manager"

const flagSchema = z.object({
  key: z.string().min(1),
  enabled: z.boolean(),
  description: z.string().optional(),
  percentage: z.number().min(0).max(100).optional(),
  allowUserIds: z.array(z.string()).optional(),
  attributeRules: z
    .array(
      z.object({
        attribute: z.string().min(1),
        operator: z.enum(["eq", "contains"]),
        value: z.string(),
      })
    )
    .optional(),
})

const evaluateSchema = z.object({
  key: z.string().min(1),
  context: z
    .object({
      userId: z.string().optional(),
      attributes: z
        .record(
          z.string(),
          z.union([z.string(), z.number(), z.boolean(), z.null()])
        )
        .optional(),
    })
    .optional(),
})

/** HTTP boundary — validate input, call manager, map status codes. */
export class FlagsController {
  constructor(private readonly manager: FlagsManager) {}

  routes(): Hono {
    const app = new Hono()

    app.get("/flags", async (c) => {
      const flags = await this.manager.listFlags()
      return c.json({ flags })
    })

    app.get("/flags/:key", async (c) => {
      const flag = await this.manager.getFlag(c.req.param("key"))
      if (!flag) return c.json({ error: "not_found" }, 404)
      return c.json(flag)
    })

    app.put("/flags/:key", async (c) => {
      const key = c.req.param("key")
      const body = flagSchema.parse(await c.req.json())
      try {
        const flag = await this.manager.upsertFlag(key, body)
        return c.json(flag)
      } catch (error) {
        if (error instanceof FlagKeyMismatchError) {
          return c.json({ error: "key_mismatch" }, 400)
        }
        throw error
      }
    })

    app.delete("/flags/:key", async (c) => {
      await this.manager.deleteFlag(c.req.param("key"))
      return c.body(null, 204)
    })

    app.post("/evaluate", async (c) => {
      const body = evaluateSchema.parse(await c.req.json())
      const result = await this.manager.evaluate(body.key, body.context)
      return c.json(result)
    })

    return app
  }
}
