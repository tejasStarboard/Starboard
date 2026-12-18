import {
  hasPermission,
  parseMembershipFromHeaders,
  type PermissionChecker,
} from "@workspace/auth"
import { Hono } from "hono"

import type { PricingTierManager } from "../managers/pricing-tier.manager"
import {
  createPricingTierSchema,
  mapCreatePricingTierBody,
  mapUpdatePricingTierBody,
  updatePricingTierSchema,
} from "../schemas/pricing-tier.schemas"
import { PricingTierServiceError } from "../services/pricing-tier.service"

export class PricingTierController {
  constructor(
    private readonly manager: PricingTierManager,
    private readonly permissions: PermissionChecker
  ) {}

  routes(): Hono {
    const app = new Hono()

    app.get(
      "/pricing-tiers",
      hasPermission(this.permissions, "quotes:read"),
      async (c) => {
        const membership = parseMembershipFromHeaders(c.req.raw.headers)
        if (!membership) return c.json({ error: "no_organization" }, 400)
        const items = await this.manager.list(membership.organizationId)
        return c.json({ items })
      }
    )

    app.post(
      "/pricing-tiers",
      hasPermission(this.permissions, "quotes:write"),
      async (c) => {
        const membership = parseMembershipFromHeaders(c.req.raw.headers)
        if (!membership) return c.json({ error: "no_organization" }, 400)
        const body = createPricingTierSchema.parse(await c.req.json())
        const item = await this.manager.create(
          mapCreatePricingTierBody(membership.organizationId, body)
        )
        return c.json(item, 201)
      }
    )

    app.put(
      "/pricing-tiers/:id",
      hasPermission(this.permissions, "quotes:write"),
      async (c) => {
        const membership = parseMembershipFromHeaders(c.req.raw.headers)
        if (!membership) return c.json({ error: "no_organization" }, 400)
        const body = updatePricingTierSchema.parse(await c.req.json())
        try {
          const item = await this.manager.update(
            membership.organizationId,
            c.req.param("id"),
            mapUpdatePricingTierBody(body)
          )
          return c.json(item)
        } catch (err) {
          if (
            err instanceof PricingTierServiceError &&
            err.code === "not_found"
          ) {
            return c.json({ error: "not_found", message: err.message }, 404)
          }
          throw err
        }
      }
    )

    app.delete(
      "/pricing-tiers/:id",
      hasPermission(this.permissions, "quotes:write"),
      async (c) => {
        const membership = parseMembershipFromHeaders(c.req.raw.headers)
        if (!membership) return c.json({ error: "no_organization" }, 400)
        try {
          await this.manager.delete(
            membership.organizationId,
            c.req.param("id")
          )
          return c.json({ ok: true })
        } catch (err) {
          if (
            err instanceof PricingTierServiceError &&
            err.code === "not_found"
          ) {
            return c.json({ error: "not_found", message: err.message }, 404)
          }
          throw err
        }
      }
    )

    return app
  }
}
