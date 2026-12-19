import {
  hasPermission,
  parseMembershipFromHeaders,
  parseUserFromHeaders,
  type PermissionChecker,
} from "@workspace/auth"
import {
  PATHOLOGY_PANELS,
  PATHOLOGY_RATE_LIST_CATALOG,
  PATHOLOGY_SURCHARGES,
  PATHOLOGY_TESTS,
} from "@pathology-lab/quotes"
import { Hono } from "hono"

import type { QuoteManager } from "../managers/quote.manager"
import {
  addCatalogLineSchema,
  createQuoteSchema,
  saveQuoteSchema,
} from "../schemas/quote.schemas"
import { QuoteServiceError } from "../services/quote.service"

export class QuoteController {
  constructor(
    private readonly manager: QuoteManager,
    private readonly permissions: PermissionChecker
  ) {}

  routes(): Hono {
    const app = new Hono()

    app.get("/catalog", hasPermission(this.permissions, "quotes:read"), (c) => {
      return c.json({
        tests: PATHOLOGY_TESTS,
        panels: PATHOLOGY_PANELS,
        surcharges: PATHOLOGY_SURCHARGES,
        rateLists: PATHOLOGY_RATE_LIST_CATALOG,
      })
    })

    app.get(
      "/quotes",
      hasPermission(this.permissions, "quotes:read"),
      async (c) => {
        const membership = parseMembershipFromHeaders(c.req.raw.headers)
        if (!membership) return c.json({ error: "no_organization" }, 400)
        const items = await this.manager.list(membership.organizationId)
        return c.json({ items, total: items.length })
      }
    )

    app.post(
      "/quotes",
      hasPermission(this.permissions, "quotes:write"),
      async (c) => {
        const user = parseUserFromHeaders(c.req.raw.headers)
        const membership = parseMembershipFromHeaders(c.req.raw.headers)
        if (!user) return c.json({ error: "unauthorized" }, 401)
        if (!membership) return c.json({ error: "no_organization" }, 400)
        const body = createQuoteSchema.parse(
          await c.req.json().catch(() => ({}))
        )
        const detail = await this.manager.createDraft({
          orgId: membership.organizationId,
          userId: user.id,
          customerNameSnapshot: body.customerNameSnapshot ?? null,
        })
        return c.json(detail, 201)
      }
    )

    app.get(
      "/quotes/:id",
      hasPermission(this.permissions, "quotes:read"),
      async (c) => {
        const membership = parseMembershipFromHeaders(c.req.raw.headers)
        if (!membership) return c.json({ error: "no_organization" }, 400)
        try {
          const detail = await this.manager.get(
            membership.organizationId,
            c.req.param("id")
          )
          return c.json(detail)
        } catch (err) {
          return quoteError(c, err)
        }
      }
    )

    app.put(
      "/quotes/:id",
      hasPermission(this.permissions, "quotes:write"),
      async (c) => {
        const user = parseUserFromHeaders(c.req.raw.headers)
        const membership = parseMembershipFromHeaders(c.req.raw.headers)
        if (!membership) return c.json({ error: "no_organization" }, 400)
        const body = saveQuoteSchema.parse(await c.req.json())
        try {
          const detail = await this.manager.saveDraft({
            orgId: membership.organizationId,
            quoteId: c.req.param("id"),
            actorUserId: user?.id ?? null,
            customerNameSnapshot: body.customerNameSnapshot,
            customerEmailSnapshot: body.customerEmailSnapshot ?? null,
            displayCurrency: body.displayCurrency,
            validTo: body.validTo ?? null,
            details: body.details,
            chargeLines: body.chargeLines.map((line) => ({
              code: line.code ?? null,
              name: line.name,
              kind: line.kind,
              buyAmount: line.buyAmount ?? null,
              sellAmount: line.sellAmount ?? null,
              details: line.details,
            })),
          })
          return c.json(detail)
        } catch (err) {
          return quoteError(c, err)
        }
      }
    )

    app.post(
      "/quotes/:id/lines",
      hasPermission(this.permissions, "quotes:write"),
      async (c) => {
        const membership = parseMembershipFromHeaders(c.req.raw.headers)
        if (!membership) return c.json({ error: "no_organization" }, 400)
        const body = addCatalogLineSchema.parse(await c.req.json())
        try {
          const detail = await this.manager.get(
            membership.organizationId,
            c.req.param("id")
          )
          const line = this.manager.catalogLine(
            body.kind,
            body.catalogId,
            body.rateListId ?? detail.quote.details.rateListId
          )
          return c.json(line)
        } catch (err) {
          return quoteError(c, err)
        }
      }
    )

    return app
  }
}

function quoteError(
  c: { json: (body: unknown, status: number) => Response },
  err: unknown
) {
  if (err instanceof QuoteServiceError && err.code === "not_found") {
    return c.json({ error: "not_found", message: err.message }, 404)
  }
  if (err instanceof QuoteServiceError && err.code === "invalid") {
    return c.json({ error: "invalid", message: err.message }, 400)
  }
  throw err
}
