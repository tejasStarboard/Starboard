import {
  hasPermission,
  parseMembershipFromHeaders,
  parseUserFromHeaders,
  type PermissionChecker,
} from "@workspace/auth"
import type { Hono } from "hono"

import type { QuoteManager } from "../managers/quote.manager"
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
import { handleServiceError } from "./quote-controller-error"

export function registerQuoteWriteRoutes(
  app: Hono,
  manager: QuoteManager,
  permissions: PermissionChecker
) {
  app.post("/quotes", hasPermission(permissions, "quotes:write"), async (c) => {
    const user = parseUserFromHeaders(c.req.raw.headers)
    const membership = parseMembershipFromHeaders(c.req.raw.headers)
    if (!user) return c.json({ error: "unauthorized" }, 401)
    if (!membership) return c.json({ error: "no_organization" }, 400)

    const body = createQuoteSchema.parse(await c.req.json().catch(() => ({})))
    const detail = await manager.createDraft({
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
  })

  app.put(
    "/quotes/:id",
    hasPermission(permissions, "quotes:write"),
    async (c) => {
      const membership = parseMembershipFromHeaders(c.req.raw.headers)
      if (!membership) return c.json({ error: "no_organization" }, 400)

      const body = saveQuoteSchema.parse(await c.req.json())
      try {
        const user = parseUserFromHeaders(c.req.raw.headers)
        const detail = await manager.saveDraft({
          orgId: membership.organizationId,
          quoteId: c.req.param("id"),
          actorUserId: user?.id ?? null,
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
          fxRates: body.fxRates,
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
    hasPermission(permissions, "quotes:send"),
    async (c) => {
      const user = parseUserFromHeaders(c.req.raw.headers)
      const membership = parseMembershipFromHeaders(c.req.raw.headers)
      if (!user) return c.json({ error: "unauthorized" }, 401)
      if (!membership) return c.json({ error: "no_organization" }, 400)
      try {
        const detail = await manager.send({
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
    hasPermission(permissions, "quotes:write"),
    async (c) => {
      const membership = parseMembershipFromHeaders(c.req.raw.headers)
      if (!membership) return c.json({ error: "no_organization" }, 400)
      const body = setOutcomeSchema.parse(await c.req.json())
      try {
        const detail = await manager.setOutcome({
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
    hasPermission(permissions, "quotes:write"),
    async (c) => {
      const user = parseUserFromHeaders(c.req.raw.headers)
      const membership = parseMembershipFromHeaders(c.req.raw.headers)
      if (!membership) return c.json({ error: "no_organization" }, 400)
      const body = setStatusSchema.parse(await c.req.json())
      try {
        const detail = await manager.setStatus({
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
    hasPermission(permissions, "quotes:write"),
    async (c) => {
      const user = parseUserFromHeaders(c.req.raw.headers)
      const membership = parseMembershipFromHeaders(c.req.raw.headers)
      if (!membership) return c.json({ error: "no_organization" }, 400)
      const body = setOwnerSchema.parse(await c.req.json())
      try {
        const detail = await manager.setOwner({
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
    hasPermission(permissions, "quotes:write"),
    async (c) => {
      const membership = parseMembershipFromHeaders(c.req.raw.headers)
      if (!membership) return c.json({ error: "no_organization" }, 400)
      const body = applyPricingTierSchema.parse(
        await c.req.json().catch(() => ({}))
      )
      try {
        const detail = await manager.applyPricingTier({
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
    hasPermission(permissions, "quotes:write"),
    async (c) => {
      const user = parseUserFromHeaders(c.req.raw.headers)
      const membership = parseMembershipFromHeaders(c.req.raw.headers)
      if (!user) return c.json({ error: "unauthorized" }, 401)
      if (!membership) return c.json({ error: "no_organization" }, 400)
      try {
        const detail = await manager.revise({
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

  app.post(
    "/quotes/:id/apply-offer",
    hasPermission(permissions, "quotes:write"),
    async (c) => {
      const user = parseUserFromHeaders(c.req.raw.headers)
      const membership = parseMembershipFromHeaders(c.req.raw.headers)
      if (!user) return c.json({ error: "unauthorized" }, 401)
      if (!membership) return c.json({ error: "no_organization" }, 400)
      const body = applyOfferSchema.parse(await c.req.json())
      try {
        const detail = await manager.applyOffer({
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
}
