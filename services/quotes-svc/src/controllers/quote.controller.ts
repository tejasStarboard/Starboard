import {
  hasPermission,
  parseMembershipFromHeaders,
  parseUserFromHeaders,
  type PermissionChecker,
} from "@workspace/auth"
import { Hono } from "hono"

import type { QuoteManager } from "../managers/quote.manager"
import { createBookingRequestSchema } from "../schemas/lifecycle.schemas"
import { searchLocations } from "../lib/locations"
import { listQuotesQuerySchema } from "../schemas/list.schemas"
import { applyOfferSchema, mapOfferChargeLines } from "../schemas/offer.schemas"
import { applyPricingTierSchema } from "../schemas/pricing-tier.schemas"
import {
  createQuoteSchema,
  mapChargeLineBody,
  mapLaneBody,
  saveQuoteSchema,
  setOutcomeSchema,
  setOwnerSchema,
  setStatusSchema,
} from "../schemas/quote.schemas"
import { QuoteServiceError } from "../services/quote.service"

function serviceErrorPayload(err: QuoteServiceError): {
  status: 400 | 404 | 409
  body: { error: string; message: string }
} {
  if (err.code === "not_found") {
    return {
      status: 404,
      body: { error: "not_found", message: err.message },
    }
  }
  if (err.code === "not_editable") {
    return {
      status: 409,
      body: { error: "not_editable", message: err.message },
    }
  }
  return {
    status: 400,
    body: { error: "invalid", message: err.message },
  }
}

function handleServiceError(err: unknown) {
  if (err instanceof QuoteServiceError) {
    return serviceErrorPayload(err)
  }
  throw err
}

export class QuoteController {
  constructor(
    private readonly manager: QuoteManager,
    private readonly permissions: PermissionChecker
  ) {}

  routes(): Hono {
    const app = new Hono()

    app.get(
      "/quotes",
      hasPermission(this.permissions, "quotes:read"),
      async (c) => {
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
          this.manager.list(membership.organizationId, {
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
          this.manager.listOwners(membership.organizationId),
        ])
        return c.json({
          items: page.items,
          total: page.total,
          limit: page.limit,
          offset: page.offset,
          statusCounts: page.statusCounts,
          owners,
        })
      }
    )

    app.get(
      "/locations",
      hasPermission(this.permissions, "quotes:read"),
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
          subject: body.subject ?? null,
          source: body.source ?? "manual",
          customerCompanyId: body.customerCompanyId ?? null,
          customerNameSnapshot: body.customerNameSnapshot ?? null,
          customerEmailSnapshot: body.customerEmailSnapshot ?? null,
          displayCurrency: body.displayCurrency,
          incoterm: body.incoterm ?? null,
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
          const { status, body } = handleServiceError(err)
          return c.json(body, status)
        }
      }
    )

    app.put(
      "/quotes/:id",
      hasPermission(this.permissions, "quotes:write"),
      async (c) => {
        const membership = parseMembershipFromHeaders(c.req.raw.headers)
        if (!membership) return c.json({ error: "no_organization" }, 400)

        const body = saveQuoteSchema.parse(await c.req.json())
        try {
          const detail = await this.manager.saveDraft({
            orgId: membership.organizationId,
            quoteId: c.req.param("id"),
            subject: body.subject ?? null,
            incoterm: body.incoterm ?? null,
            commodity: body.commodity ?? null,
            displayCurrency: body.displayCurrency,
            validFrom: body.validFrom ?? null,
            validTo: body.validTo ?? null,
            customerCompanyId: body.customerCompanyId ?? null,
            customerNameSnapshot: body.customerNameSnapshot ?? null,
            customerEmailSnapshot: body.customerEmailSnapshot ?? null,
            customerCompanyType: body.customerCompanyType ?? null,
            labels: body.labels ?? [],
            lanes: body.lanes.map(mapLaneBody),
            chargeLines: body.chargeLines.map(mapChargeLineBody),
          })
          return c.json(detail)
        } catch (err) {
          const { status, body: payload } = handleServiceError(err)
          return c.json(payload, status)
        }
      }
    )

    app.post(
      "/quotes/:id/send",
      hasPermission(this.permissions, "quotes:send"),
      async (c) => {
        const user = parseUserFromHeaders(c.req.raw.headers)
        const membership = parseMembershipFromHeaders(c.req.raw.headers)
        if (!user) return c.json({ error: "unauthorized" }, 401)
        if (!membership) return c.json({ error: "no_organization" }, 400)
        try {
          const detail = await this.manager.send({
            orgId: membership.organizationId,
            quoteId: c.req.param("id"),
            actorUserId: user.id,
          })
          return c.json(detail)
        } catch (err) {
          const { status, body } = handleServiceError(err)
          return c.json(body, status)
        }
      }
    )

    app.post(
      "/quotes/:id/outcome",
      hasPermission(this.permissions, "quotes:write"),
      async (c) => {
        const membership = parseMembershipFromHeaders(c.req.raw.headers)
        if (!membership) return c.json({ error: "no_organization" }, 400)
        const body = setOutcomeSchema.parse(await c.req.json())
        try {
          const detail = await this.manager.setOutcome({
            orgId: membership.organizationId,
            quoteId: c.req.param("id"),
            status: body.status,
            reason: body.reason ?? null,
          })
          return c.json(detail)
        } catch (err) {
          const { status, body: payload } = handleServiceError(err)
          return c.json(payload, status)
        }
      }
    )

    app.post(
      "/quotes/:id/status",
      hasPermission(this.permissions, "quotes:write"),
      async (c) => {
        const user = parseUserFromHeaders(c.req.raw.headers)
        const membership = parseMembershipFromHeaders(c.req.raw.headers)
        if (!membership) return c.json({ error: "no_organization" }, 400)
        const body = setStatusSchema.parse(await c.req.json())
        try {
          const detail = await this.manager.setStatus({
            orgId: membership.organizationId,
            quoteId: c.req.param("id"),
            status: body.status,
            actorUserId: user?.id ?? null,
          })
          return c.json(detail)
        } catch (err) {
          const { status, body: payload } = handleServiceError(err)
          return c.json(payload, status)
        }
      }
    )

    app.post(
      "/quotes/:id/owner",
      hasPermission(this.permissions, "quotes:write"),
      async (c) => {
        const user = parseUserFromHeaders(c.req.raw.headers)
        const membership = parseMembershipFromHeaders(c.req.raw.headers)
        if (!membership) return c.json({ error: "no_organization" }, 400)
        const body = setOwnerSchema.parse(await c.req.json())
        try {
          const detail = await this.manager.setOwner({
            orgId: membership.organizationId,
            quoteId: c.req.param("id"),
            ownerUserId: body.ownerUserId,
            actorUserId: user?.id ?? null,
          })
          return c.json(detail)
        } catch (err) {
          const { status, body: payload } = handleServiceError(err)
          return c.json(payload, status)
        }
      }
    )

    app.post(
      "/quotes/:id/apply-pricing-tier",
      hasPermission(this.permissions, "quotes:write"),
      async (c) => {
        const membership = parseMembershipFromHeaders(c.req.raw.headers)
        if (!membership) return c.json({ error: "no_organization" }, 400)
        const body = applyPricingTierSchema.parse(
          await c.req.json().catch(() => ({}))
        )
        try {
          const detail = await this.manager.applyPricingTier({
            orgId: membership.organizationId,
            quoteId: c.req.param("id"),
            pricingTierId: body.pricingTierId ?? null,
          })
          return c.json(detail)
        } catch (err) {
          const { status, body: payload } = handleServiceError(err)
          return c.json(payload, status)
        }
      }
    )

    app.post(
      "/quotes/:id/revise",
      hasPermission(this.permissions, "quotes:write"),
      async (c) => {
        const user = parseUserFromHeaders(c.req.raw.headers)
        const membership = parseMembershipFromHeaders(c.req.raw.headers)
        if (!user) return c.json({ error: "unauthorized" }, 401)
        if (!membership) return c.json({ error: "no_organization" }, 400)
        try {
          const detail = await this.manager.revise({
            orgId: membership.organizationId,
            quoteId: c.req.param("id"),
            actorUserId: user.id,
          })
          return c.json(detail, 201)
        } catch (err) {
          const { status, body } = handleServiceError(err)
          return c.json(body, status)
        }
      }
    )

    app.get(
      "/quotes/:id/events",
      hasPermission(this.permissions, "quotes:read"),
      async (c) => {
        const membership = parseMembershipFromHeaders(c.req.raw.headers)
        if (!membership) return c.json({ error: "no_organization" }, 400)
        try {
          const items = await this.manager.listEvents(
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

    app.get(
      "/quotes/:id/booking-requests",
      hasPermission(this.permissions, "quotes:read"),
      async (c) => {
        const membership = parseMembershipFromHeaders(c.req.raw.headers)
        if (!membership) return c.json({ error: "no_organization" }, 400)
        try {
          const items = await this.manager.listBookingRequests(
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

    app.post(
      "/quotes/:id/booking-requests",
      hasPermission(this.permissions, "quotes:write"),
      async (c) => {
        const user = parseUserFromHeaders(c.req.raw.headers)
        const membership = parseMembershipFromHeaders(c.req.raw.headers)
        if (!user) return c.json({ error: "unauthorized" }, 401)
        if (!membership) return c.json({ error: "no_organization" }, 400)
        const body = createBookingRequestSchema.parse(
          await c.req.json().catch(() => ({}))
        )
        try {
          const item = await this.manager.createBookingRequest({
            orgId: membership.organizationId,
            quoteId: c.req.param("id"),
            actorUserId: user.id,
            channel: body.channel,
            notes: body.notes ?? null,
            chargeLineIds: body.chargeLineIds,
          })
          return c.json(item, 201)
        } catch (err) {
          const { status, body: payload } = handleServiceError(err)
          return c.json(payload, status)
        }
      }
    )

    app.post(
      "/quotes/:id/apply-offer",
      hasPermission(this.permissions, "quotes:write"),
      async (c) => {
        const user = parseUserFromHeaders(c.req.raw.headers)
        const membership = parseMembershipFromHeaders(c.req.raw.headers)
        if (!user) return c.json({ error: "unauthorized" }, 401)
        if (!membership) return c.json({ error: "no_organization" }, 400)
        const body = applyOfferSchema.parse(await c.req.json())
        try {
          const detail = await this.manager.applyOffer({
            orgId: membership.organizationId,
            quoteId: c.req.param("id"),
            actorUserId: user.id,
            source: body.source,
            sourceRateId: body.sourceRateId,
            carrierName: body.carrierName ?? null,
            vendorName: body.vendorName ?? null,
            originName: body.originName ?? null,
            destinationName: body.destinationName ?? null,
            transitDaysMin: body.transitDaysMin ?? null,
            transitDaysMax: body.transitDaysMax ?? null,
            chargeLines: mapOfferChargeLines(body),
          })
          return c.json(detail)
        } catch (err) {
          const { status, body: payload } = handleServiceError(err)
          return c.json(payload, status)
        }
      }
    )

    app.post(
      "/quotes/:id/export-pdf",
      hasPermission(this.permissions, "quotes:read"),
      async (c) => {
        const membership = parseMembershipFromHeaders(c.req.raw.headers)
        if (!membership) return c.json({ error: "no_organization" }, 400)
        try {
          const result = await this.manager.exportPdf({
            orgId: membership.organizationId,
            quoteId: c.req.param("id"),
          })
          return c.json(result)
        } catch (err) {
          const { status, body } = handleServiceError(err)
          return c.json(body, status)
        }
      }
    )

    return app
  }
}
