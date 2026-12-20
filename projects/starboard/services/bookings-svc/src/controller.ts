import {
  hasPermission,
  parseMembershipFromHeaders,
  parseUserFromHeaders,
  type PermissionChecker,
} from "@workspace/auth"
import { Hono } from "hono"
import { z } from "zod"

import { asForm } from "@workspace/bookings"

import type { BookingManager } from "./manager"
import { BookingServiceError } from "./service"

const partySchema = z.object({
  name: z.string().optional(),
  email: z.string().optional(),
  address: z.string().optional(),
})

const formSchema = z.object({
  containerTypes: z.array(z.string()).optional(),
  weight: z.string().nullable().optional(),
  qty: z.number().nullable().optional(),
  extras: z.record(z.string(), z.string()).optional(),
  cargoDescription: z.string().nullable().optional(),
  additionalServices: z.string().nullable().optional(),
  bookingParty: partySchema.optional(),
  shipper: partySchema.optional(),
})

const csv = z
  .union([z.string(), z.array(z.string())])
  .optional()
  .transform((value) => {
    if (value == null || value === "") return []
    if (Array.isArray(value)) {
      return value.map((item) => item.trim()).filter(Boolean)
    }
    return value
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean)
  })

const listSchema = z.object({
  q: z.string().optional(),
  customer: z.string().optional(),
  mode: csv,
  status: csv,
})

const customersQuerySchema = z.object({
  q: z.string().trim().optional(),
  limit: z.coerce.number().int().min(1).max(50).optional(),
})

const createSchema = z.object({
  quoteId: z.string().uuid(),
  mode: z.string().min(1),
  carrierSlug: z.string().min(1),
  form: formSchema.optional(),
  externalBookingId: z.string().optional(),
  externalQuoteId: z.string().optional(),
})

const amendSchema = z.object({
  form: formSchema,
  reason: z.string().trim().min(1),
  externalBookingId: z.string().optional(),
  externalQuoteId: z.string().optional(),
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
      "/customers",
      hasPermission(this.permissions, "quotes:read"),
      async (c) => {
        const membership = parseMembershipFromHeaders(c.req.raw.headers)
        if (!membership) return c.json({ error: "no_organization" }, 400)
        const query = customersQuerySchema.parse({
          q: c.req.query("q") ?? undefined,
          limit: c.req.query("limit") ?? undefined,
        })
        const items = await this.manager.searchCustomers(
          membership.organizationId,
          query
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
        const query = listSchema.parse({
          q: c.req.query("q") ?? undefined,
          customer: c.req.query("customer") ?? undefined,
          mode: c.req.queries("mode") ?? c.req.query("mode"),
          status: c.req.queries("status") ?? c.req.query("status"),
        })
        return c.json(await this.manager.list(membership.organizationId, query))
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
            {
              ...body,
              form: body.form ? asForm(body.form) : undefined,
            }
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
              {
                ...body,
                form: asForm(body.form),
              }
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
