import {
  hasPermission,
  parseMembershipFromHeaders,
  type PermissionChecker,
} from "@workspace/auth"
import type { Hono } from "hono"

import type { QuoteManager } from "../managers/quote.manager"
import { searchLocations } from "../lib/locations"
import {
  listCustomersQuerySchema,
  listQuotesQuerySchema,
} from "../schemas/list.schemas"
import { handleServiceError } from "./quote-controller-error"

export function registerQuoteReadRoutes(
  app: Hono,
  manager: QuoteManager,
  permissions: PermissionChecker
) {
  app.get("/quotes", hasPermission(permissions, "quotes:read"), async (c) => {
    const membership = parseMembershipFromHeaders(c.req.raw.headers)
    if (!membership) {
      return c.json({ error: "no_organization" }, 400)
    }
    const query = listQuotesQuerySchema.parse({
      limit: c.req.query("limit") ?? undefined,
      offset: c.req.query("offset") ?? undefined,
      q: c.req.query("q") ?? undefined,
      customer: c.req.query("customer") ?? undefined,
      ownerUserId: c.req.query("ownerUserId") ?? undefined,
      mode: c.req.query("mode") ?? undefined,
      status: c.req.query("status") ?? undefined,
      companyType: c.req.query("companyType") ?? undefined,
      createdFrom: c.req.query("createdFrom") ?? undefined,
      createdTo: c.req.query("createdTo") ?? undefined,
      origin: c.req.query("origin") ?? undefined,
      destination: c.req.query("destination") ?? undefined,
      pol: c.req.query("pol") ?? undefined,
      pod: c.req.query("pod") ?? undefined,
      expiringFrom: c.req.query("expiringFrom") ?? undefined,
      expiringTo: c.req.query("expiringTo") ?? undefined,
    })
    const [page, owners] = await Promise.all([
      manager.list(membership.organizationId, {
        quoteQuery: query.q,
        customer: query.customer,
        ownerUserId: query.ownerUserId,
        mode: query.mode,
        status: query.status,
        companyType: query.companyType,
        createdFrom: query.createdFrom ?? null,
        createdTo: query.createdTo ?? null,
        origin: query.origin,
        destination: query.destination,
        pol: query.pol,
        pod: query.pod,
        expiringFrom: query.expiringFrom ?? null,
        expiringTo: query.expiringTo ?? null,
        limit: query.limit,
        offset: query.offset,
      }),
      manager.listOwners(membership.organizationId),
    ])
    return c.json({
      items: page.items,
      total: page.total,
      limit: page.limit,
      offset: page.offset,
      statusCounts: page.statusCounts,
      owners,
    })
  })

  app.get(
    "/quotes/meta",
    hasPermission(permissions, "quotes:read"),
    async (c) => {
      const membership = parseMembershipFromHeaders(c.req.raw.headers)
      if (!membership) {
        return c.json({ error: "no_organization" }, 400)
      }
      const meta = await manager.listMeta(membership.organizationId)
      return c.json(meta)
    }
  )

  app.get(
    "/customers",
    hasPermission(permissions, "quotes:read"),
    async (c) => {
      const membership = parseMembershipFromHeaders(c.req.raw.headers)
      if (!membership) {
        return c.json({ error: "no_organization" }, 400)
      }
      const query = listCustomersQuerySchema.parse({
        q: c.req.query("q") ?? undefined,
        limit: c.req.query("limit") ?? undefined,
      })
      const items = await manager.searchCustomers(membership.organizationId, {
        q: query.q,
        limit: query.limit,
      })
      return c.json({ items })
    }
  )

  app.get(
    "/locations",
    hasPermission(permissions, "quotes:read"),
    async (c) => {
      const membership = parseMembershipFromHeaders(c.req.raw.headers)
      if (!membership) {
        return c.json({ error: "no_organization" }, 400)
      }
      const q = c.req.query("q") ?? ""
      const limitRaw = c.req.query("limit")
      const limit = limitRaw ? Number(limitRaw) : 20
      const items = await searchLocations(
        q,
        Number.isFinite(limit) ? limit : 20
      )
      return c.json({ items })
    }
  )

  app.get(
    "/quotes/:id",
    hasPermission(permissions, "quotes:read"),
    async (c) => {
      const membership = parseMembershipFromHeaders(c.req.raw.headers)
      if (!membership) return c.json({ error: "no_organization" }, 400)
      try {
        const detail = await manager.get(
          membership.organizationId,
          c.req.param("id")
        )
        return c.json(detail)
      } catch (err) {
        const { status, body } = handleServiceError(err)
        return c.json(body, status)
      }
    }
  )

  app.get(
    "/quotes/:id/events",
    hasPermission(permissions, "quotes:read"),
    async (c) => {
      const membership = parseMembershipFromHeaders(c.req.raw.headers)
      if (!membership) return c.json({ error: "no_organization" }, 400)
      try {
        const items = await manager.listEvents(
          membership.organizationId,
          c.req.param("id")
        )
        return c.json({ items })
      } catch (err) {
        const { status, body } = handleServiceError(err)
        return c.json(body, status)
      }
    }
  )
}
