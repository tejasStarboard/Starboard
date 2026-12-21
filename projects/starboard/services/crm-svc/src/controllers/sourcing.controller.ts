import { hasPermission, type PermissionChecker } from "@workspace/auth"
import { Hono } from "hono"
import { z } from "zod"

import { handleCrmError, listQuery, requireOrg } from "../crm-http"
import type { CrmManager } from "../managers/crm.manager"
import { crmWriteSchema } from "./crm-write-schema"

const receiveSchema = z.object({
  buyAmount: z.string().nullable().optional(),
  currency: z.string().optional(),
  validFrom: z.string().nullable().optional(),
  validTo: z.string().nullable().optional(),
  notes: z.string().nullable().optional(),
  charges: z
    .array(
      z.object({
        name: z.string(),
        kind: z.string().optional(),
        buyAmount: z.string(),
        currency: z.string().optional(),
        quantity: z.string().optional(),
        unit: z.string().nullable().optional(),
        calcMethod: z.string().optional(),
        isBaseFreight: z.boolean().optional(),
      })
    )
    .optional(),
})

const applySchema = z.object({
  quoteId: z.string().trim().min(1).optional(),
})

export class SourcingController {
  constructor(
    private readonly manager: CrmManager,
    private readonly permissions: PermissionChecker
  ) {}

  routes(): Hono {
    const app = new Hono()
    const read = hasPermission(this.permissions, "quotes:read")
    const write = hasPermission(this.permissions, "quotes:write")

    app.get("/rate-requests", read, async (c) => {
      const org = requireOrg(c)
      if ("error" in org) return org.error
      return c.json({
        items: await this.manager.listRateRequests(org.orgId, listQuery(c)),
      })
    })

    app.post("/rate-requests", write, async (c) => {
      const org = requireOrg(c)
      if ("error" in org) return org.error
      try {
        const body = crmWriteSchema.parse(await c.req.json().catch(() => ({})))
        return c.json(
          await this.manager.createRateRequest(org.orgId, body),
          201
        )
      } catch (err) {
        const handled = handleCrmError(err)
        return c.json(handled.body, handled.status)
      }
    })

    app.get("/rate-requests/:id", read, async (c) => {
      const org = requireOrg(c)
      if ("error" in org) return org.error
      try {
        return c.json(
          await this.manager.getRateRequest(org.orgId, c.req.param("id"))
        )
      } catch (err) {
        const handled = handleCrmError(err)
        return c.json(handled.body, handled.status)
      }
    })

    app.put("/rate-requests/:id", write, async (c) => {
      const org = requireOrg(c)
      if ("error" in org) return org.error
      try {
        const body = crmWriteSchema.parse(await c.req.json().catch(() => ({})))
        return c.json(
          await this.manager.updateRateRequest(
            org.orgId,
            c.req.param("id"),
            body
          )
        )
      } catch (err) {
        const handled = handleCrmError(err)
        return c.json(handled.body, handled.status)
      }
    })

    app.delete("/rate-requests/:id", write, async (c) => {
      const org = requireOrg(c)
      if ("error" in org) return org.error
      try {
        await this.manager.deactivateRateRequest(org.orgId, c.req.param("id"))
        return c.json({ ok: true })
      } catch (err) {
        const handled = handleCrmError(err)
        return c.json(handled.body, handled.status)
      }
    })

    app.post("/rate-requests/:id/receive", write, async (c) => {
      const org = requireOrg(c)
      if ("error" in org) return org.error
      try {
        const body = receiveSchema.parse(await c.req.json().catch(() => ({})))
        return c.json(
          await this.manager.receiveRateRequest(org.orgId, c.req.param("id"), {
            ...body,
            charges: body.charges?.map((charge) => ({
              name: charge.name,
              kind: charge.kind ?? "freight",
              buyAmount: charge.buyAmount,
              currency: charge.currency ?? "USD",
              quantity: charge.quantity ?? "1",
              unit: charge.unit ?? null,
              calcMethod: charge.calcMethod ?? "flat",
              isBaseFreight: charge.isBaseFreight ?? false,
            })),
          })
        )
      } catch (err) {
        const handled = handleCrmError(err)
        return c.json(handled.body, handled.status)
      }
    })

    app.post("/rate-requests/:id/apply-to-quote", write, async (c) => {
      const org = requireOrg(c)
      if ("error" in org) return org.error
      try {
        const body = applySchema.parse(await c.req.json().catch(() => ({})))
        return c.json(
          await this.manager.applyRateRequest(
            org.orgId,
            c.req.param("id"),
            body.quoteId
          )
        )
      } catch (err) {
        const handled = handleCrmError(err)
        return c.json(handled.body, handled.status)
      }
    })

    return app
  }
}
