import { hasPermission, type PermissionChecker } from "@workspace/auth"
import { Hono } from "hono"
import { z } from "zod"

import { handleCrmError, listQuery, requireOrg } from "../crm-http"
import type { CrmManager } from "../managers/crm.manager"
import { crmWriteSchema } from "./crm-write-schema"

const convertSchema = z.object({
  accountId: z.string().nullable().optional(),
  contactId: z.string().nullable().optional(),
  opportunityName: z.string().optional(),
  createOpportunity: z.boolean().optional(),
})

const linkQuoteSchema = z.object({
  quoteId: z.string().trim().min(1),
})

export class PipelineController {
  constructor(
    private readonly manager: CrmManager,
    private readonly permissions: PermissionChecker
  ) {}

  routes(): Hono {
    const app = new Hono()
    const write = hasPermission(this.permissions, "quotes:write")

    this.mountCrud(app, {
      path: "/leads",
      list: (orgId, query) => this.manager.listLeads(orgId, query),
      get: (orgId, id) => this.manager.getLead(orgId, id),
      create: (orgId, body) => this.manager.createLead(orgId, body),
      update: (orgId, id, body) => this.manager.updateLead(orgId, id, body),
      remove: (orgId, id) => this.manager.deactivateLead(orgId, id),
    })
    this.mountCrud(app, {
      path: "/opportunities",
      list: (orgId, query) => this.manager.listOpportunities(orgId, query),
      get: (orgId, id) => this.manager.getOpportunity(orgId, id),
      create: (orgId, body) => this.manager.createOpportunity(orgId, body),
      update: (orgId, id, body) =>
        this.manager.updateOpportunity(orgId, id, body),
      remove: (orgId, id) => this.manager.deactivateOpportunity(orgId, id),
    })

    app.post("/leads/:id/convert", write, async (c) => {
      const org = requireOrg(c)
      if ("error" in org) return org.error
      try {
        const body = convertSchema.parse(await c.req.json().catch(() => ({})))
        return c.json(
          await this.manager.convertLead(org.orgId, c.req.param("id"), body)
        )
      } catch (err) {
        const handled = handleCrmError(err)
        return c.json(handled.body, handled.status)
      }
    })

    app.post("/opportunities/:id/create-quote", write, async (c) => {
      const org = requireOrg(c)
      if ("error" in org) return org.error
      try {
        return c.json(
          await this.manager.createQuotePayload(org.orgId, c.req.param("id"))
        )
      } catch (err) {
        const handled = handleCrmError(err)
        return c.json(handled.body, handled.status)
      }
    })

    app.post("/opportunities/:id/link-quote", write, async (c) => {
      const org = requireOrg(c)
      if ("error" in org) return org.error
      try {
        const body = linkQuoteSchema.parse(await c.req.json())
        return c.json(
          await this.manager.linkQuote(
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

  private mountCrud(
    app: Hono,
    spec: {
      path: string
      list: (
        orgId: string,
        query: ReturnType<typeof listQuery>
      ) => Promise<unknown>
      get: (orgId: string, id: string) => Promise<unknown>
      create: (orgId: string, body: Record<string, unknown>) => Promise<unknown>
      update: (
        orgId: string,
        id: string,
        body: Record<string, unknown>
      ) => Promise<unknown>
      remove: (orgId: string, id: string) => Promise<unknown>
    }
  ) {
    const read = hasPermission(this.permissions, "quotes:read")
    const write = hasPermission(this.permissions, "quotes:write")

    app.get(spec.path, read, async (c) => {
      const org = requireOrg(c)
      if ("error" in org) return org.error
      return c.json({ items: await spec.list(org.orgId, listQuery(c)) })
    })
    app.post(spec.path, write, async (c) => {
      const org = requireOrg(c)
      if ("error" in org) return org.error
      try {
        const body = crmWriteSchema.parse(await c.req.json().catch(() => ({})))
        return c.json(await spec.create(org.orgId, body), 201)
      } catch (err) {
        const handled = handleCrmError(err)
        return c.json(handled.body, handled.status)
      }
    })
    app.get(`${spec.path}/:id`, read, async (c) => {
      const org = requireOrg(c)
      if ("error" in org) return org.error
      try {
        return c.json(await spec.get(org.orgId, c.req.param("id")))
      } catch (err) {
        const handled = handleCrmError(err)
        return c.json(handled.body, handled.status)
      }
    })
    app.put(`${spec.path}/:id`, write, async (c) => {
      const org = requireOrg(c)
      if ("error" in org) return org.error
      try {
        const body = crmWriteSchema.parse(await c.req.json().catch(() => ({})))
        return c.json(await spec.update(org.orgId, c.req.param("id"), body))
      } catch (err) {
        const handled = handleCrmError(err)
        return c.json(handled.body, handled.status)
      }
    })
    app.delete(`${spec.path}/:id`, write, async (c) => {
      const org = requireOrg(c)
      if ("error" in org) return org.error
      try {
        await spec.remove(org.orgId, c.req.param("id"))
        return c.json({ ok: true })
      } catch (err) {
        const handled = handleCrmError(err)
        return c.json(handled.body, handled.status)
      }
    })
  }
}
