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
      const orgId = c.req.header("x-org-id")
      const context = {
        ...body.context,
        attributes: {
          ...body.context?.attributes,
          ...(orgId ? { orgId } : {}),
        },
      }
      const result = await this.manager.evaluate(body.key, context)
      return c.json(result)
    })

    app.get("/flags/:key/overrides", async (c) => {
      const orgId = c.req.query("orgId")
      if (!orgId) return c.json({ error: "orgId_required" }, 400)
      try {
        const override = await this.manager.getOverride(
          orgId,
          c.req.param("key")
        )
        return c.json({ orgId, key: c.req.param("key"), override })
      } catch {
        return c.json({ error: "overrides_not_supported" }, 501)
      }
    })

    app.put("/flags/:key/overrides", async (c) => {
      const key = c.req.param("key")
      const body = z
        .object({ orgId: z.string().min(1), enabled: z.boolean() })
        .parse(await c.req.json())
      try {
        await this.manager.upsertOverride({
          orgId: body.orgId,
          key,
          enabled: body.enabled,
        })
        return c.json({ orgId: body.orgId, key, enabled: body.enabled })
      } catch {
        return c.json({ error: "overrides_not_supported" }, 501)
      }
    })

    app.delete("/flags/:key/overrides", async (c) => {
      const orgId = c.req.query("orgId")
      if (!orgId) return c.json({ error: "orgId_required" }, 400)
      try {
        const ok = await this.manager.deleteOverride(orgId, c.req.param("key"))
        if (!ok) return c.json({ error: "not_found" }, 404)
        return c.body(null, 204)
      } catch {
        return c.json({ error: "overrides_not_supported" }, 501)
      }
    })

    return app
  }
}
