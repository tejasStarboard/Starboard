import {
  hasPermission,
  parseMembershipFromHeaders,
  parseUserFromHeaders,
  type PermissionChecker,
} from "@workspace/auth"
import { Hono } from "hono"
import { z } from "zod"

import type { BookingManager } from "./manager"
import { BookingServiceError } from "./service"

const formSchema = z.object({
  containerTypes: z.array(z.string()).optional(),
  weight: z.string().nullable().optional(),
  qty: z.number().nullable().optional(),
  extras: z.record(z.string(), z.string()).optional(),
})

const createSchema = z.object({
  quoteId: z.string().uuid(),
  mode: z.string().min(1),
  carrierSlug: z.string().min(1),
  form: formSchema.optional(),
})

const amendSchema = z.object({
  form: formSchema,
  reason: z.string().trim().min(1),
})

function handleError(err: unknown) {
  if (err instanceof BookingServiceError) {
    return {
      status: err.code === "not_found" ? (404 as const) : (400 as const),
      body: { error: err.code, message: err.message },
    }
  }
  throw err
}

export class BookingController {
  constructor(
    private readonly manager: BookingManager,
    private readonly permissions: PermissionChecker
  ) {}

  routes(): Hono {
    const app = new Hono()

    app.get(
      "/won-quotes",
      hasPermission(this.permissions, "quotes:read"),
      async (c) => {
        const membership = parseMembershipFromHeaders(c.req.raw.headers)
        if (!membership) return c.json({ error: "no_organization" }, 400)
        const items = await this.manager.listWonQuotes(
          membership.organizationId
        )
        return c.json({ items })
      }
    )

    app.get(
      "/bookings",
      hasPermission(this.permissions, "quotes:read"),
      async (c) => {
        const membership = parseMembershipFromHeaders(c.req.raw.headers)
        if (!membership) return c.json({ error: "no_organization" }, 400)
        const items = await this.manager.list(membership.organizationId)
        return c.json({ items })
      }
    )

    app.post(
      "/bookings",
      hasPermission(this.permissions, "quotes:write"),
      async (c) => {
        const user = parseUserFromHeaders(c.req.raw.headers)
        const membership = parseMembershipFromHeaders(c.req.raw.headers)
        if (!user) return c.json({ error: "unauthorized" }, 401)
        if (!membership) return c.json({ error: "no_organization" }, 400)
        const body = createSchema.parse(await c.req.json().catch(() => ({})))
        try {
          const item = await this.manager.create(
            membership.organizationId,
            user.id,
            body
          )
          return c.json(item, 201)
        } catch (err) {
          const handled = handleError(err)
          return c.json(handled.body, handled.status)
        }
      }
    )

    app.get(
      "/bookings/:id",
      hasPermission(this.permissions, "quotes:read"),
      async (c) => {
        const membership = parseMembershipFromHeaders(c.req.raw.headers)
        if (!membership) return c.json({ error: "no_organization" }, 400)
        try {
          return c.json(
            await this.manager.get(membership.organizationId, c.req.param("id"))
          )
        } catch (err) {
          const handled = handleError(err)
          return c.json(handled.body, handled.status)
        }
      }
    )

    app.post(
      "/bookings/:id/amend",
      hasPermission(this.permissions, "quotes:write"),
      async (c) => {
        const user = parseUserFromHeaders(c.req.raw.headers)
        const membership = parseMembershipFromHeaders(c.req.raw.headers)
        if (!user) return c.json({ error: "unauthorized" }, 401)
        if (!membership) return c.json({ error: "no_organization" }, 400)
        const body = amendSchema.parse(await c.req.json().catch(() => ({})))
        try {
          return c.json(
            await this.manager.amend(
              membership.organizationId,
              c.req.param("id"),
              user.id,
              body
            )
          )
        } catch (err) {
          const handled = handleError(err)
          return c.json(handled.body, handled.status)
        }
      }
    )

    app.post(
      "/bookings/:id/confirm",
      hasPermission(this.permissions, "quotes:write"),
      async (c) => {
        const user = parseUserFromHeaders(c.req.raw.headers)
        const membership = parseMembershipFromHeaders(c.req.raw.headers)
        if (!user) return c.json({ error: "unauthorized" }, 401)
        if (!membership) return c.json({ error: "no_organization" }, 400)
        try {
          return c.json(
            await this.manager.confirm(
              membership.organizationId,
              c.req.param("id"),
              user.id
            )
          )
        } catch (err) {
          const handled = handleError(err)
          return c.json(handled.body, handled.status)
        }
      }
    )

    app.post(
      "/bookings/:id/cancel",
      hasPermission(this.permissions, "quotes:write"),
      async (c) => {
        const user = parseUserFromHeaders(c.req.raw.headers)
        const membership = parseMembershipFromHeaders(c.req.raw.headers)
        if (!user) return c.json({ error: "unauthorized" }, 401)
        if (!membership) return c.json({ error: "no_organization" }, 400)
        try {
          return c.json(
            await this.manager.cancel(
              membership.organizationId,
              c.req.param("id"),
              user.id
            )
          )
        } catch (err) {
          const handled = handleError(err)
          return c.json(handled.body, handled.status)
        }
      }
    )

    app.delete(
      "/bookings/:id",
      hasPermission(this.permissions, "quotes:write"),
      async (c) => {
        const membership = parseMembershipFromHeaders(c.req.raw.headers)
        if (!membership) return c.json({ error: "no_organization" }, 400)
        try {
          await this.manager.remove(
            membership.organizationId,
            c.req.param("id")
          )
          return c.json({ ok: true })
        } catch (err) {
          const handled = handleError(err)
          return c.json(handled.body, handled.status)
        }
      }
    )

    return app
  }
}
