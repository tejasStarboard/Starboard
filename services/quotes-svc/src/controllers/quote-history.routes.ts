import {
  hasPermission,
  parseMembershipFromHeaders,
  parseUserFromHeaders,
  type PermissionChecker,
} from "@workspace/auth"
import type { Hono } from "hono"

import type { QuoteManager } from "../managers/quote.manager"
import {
  createBookingRequestSchema,
  restoreHistorySchema,
} from "../schemas/lifecycle.schemas"
import { handleServiceError } from "./quote-controller-error"

export function registerQuoteHistoryRoutes(
  app: Hono,
  manager: QuoteManager,
  permissions: PermissionChecker
) {
  app.get(
    "/quotes/:id/history",
    hasPermission(permissions, "quotes:read"),
    async (c) => {
      const membership = parseMembershipFromHeaders(c.req.raw.headers)
      if (!membership) return c.json({ error: "no_organization" }, 400)
      try {
        const rows = await manager.listHistory(
          membership.organizationId,
          c.req.param("id")
        )
        return c.json({
          items: rows.map((row) => ({
            id: row.id,
            type: row.type,
            actorUserId: row.actorUserId,
            payload: row.payload,
            createdAt: row.createdAt,
            canRestore: row.canRestore,
          })),
        })
      } catch (err) {
        const { status, body } = handleServiceError(err)
        return c.json(body, status)
      }
    }
  )

  app.get(
    "/quotes/:id/history/:historyId",
    hasPermission(permissions, "quotes:read"),
    async (c) => {
      const membership = parseMembershipFromHeaders(c.req.raw.headers)
      if (!membership) return c.json({ error: "no_organization" }, 400)
      try {
        const detail = await manager.getHistoryAt(
          membership.organizationId,
          c.req.param("id"),
          c.req.param("historyId")
        )
        return c.json(detail)
      } catch (err) {
        const { status, body } = handleServiceError(err)
        return c.json(body, status)
      }
    }
  )

  app.post(
    "/quotes/:id/history/:historyId/restore",
    hasPermission(permissions, "quotes:write"),
    async (c) => {
      const user = parseUserFromHeaders(c.req.raw.headers)
      const membership = parseMembershipFromHeaders(c.req.raw.headers)
      if (!user) return c.json({ error: "unauthorized" }, 401)
      if (!membership) return c.json({ error: "no_organization" }, 400)
      const body = restoreHistorySchema.parse(
        await c.req.json().catch(() => ({}))
      )
      const mode = body.mode === "replace" ? "replace" : "copy"
      try {
        const detail = await manager.restoreHistory({
          orgId: membership.organizationId,
          quoteId: c.req.param("id"),
          historyId: c.req.param("historyId"),
          actorUserId: user.id,
          mode,
        })
        return c.json(detail, mode === "copy" ? 201 : 200)
      } catch (err) {
        const { status, body: payload } = handleServiceError(err)
        return c.json(payload, status)
      }
    }
  )

  app.get(
    "/quotes/:id/booking-requests",
    hasPermission(permissions, "quotes:read"),
    async (c) => {
      const membership = parseMembershipFromHeaders(c.req.raw.headers)
      if (!membership) return c.json({ error: "no_organization" }, 400)
      try {
        const items = await manager.listBookingRequests(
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
    hasPermission(permissions, "quotes:write"),
    async (c) => {
      const user = parseUserFromHeaders(c.req.raw.headers)
      const membership = parseMembershipFromHeaders(c.req.raw.headers)
      if (!user) return c.json({ error: "unauthorized" }, 401)
      if (!membership) return c.json({ error: "no_organization" }, 400)
      const body = createBookingRequestSchema.parse(
        await c.req.json().catch(() => ({}))
      )
      try {
        const item = await manager.createBookingRequest({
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
    "/quotes/:id/export-pdf",
    hasPermission(permissions, "quotes:read"),
    async (c) => {
      const membership = parseMembershipFromHeaders(c.req.raw.headers)
      if (!membership) return c.json({ error: "no_organization" }, 400)
      try {
        const result = await manager.exportPdf({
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
}
