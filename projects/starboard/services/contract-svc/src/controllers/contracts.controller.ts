import {
  hasPermission,
  parseMembershipFromHeaders,
  type PermissionChecker,
} from "@workspace/auth"
import {
  CONTRACT_LANE_PAGE_MAX,
  CONTRACT_LANE_PAGE_SIZE,
  CONTRACT_LANE_SORTS,
} from "@workspace/contract"
import { Hono } from "hono"
import { z } from "zod"

import type { CatalogManager } from "../managers/catalog.manager"
import { CatalogServiceError } from "../services/catalog.service"

const writeSchema = z.object({
  name: z.string().optional(),
  status: z.string().optional(),
  validFrom: z.string().nullable().optional(),
  validTo: z.string().nullable().optional(),
  isActive: z.boolean().optional(),
  details: z.unknown().optional(),
})

const laneListSchema = z.object({
  limit: z.coerce
    .number()
    .int()
    .min(1)
    .max(CONTRACT_LANE_PAGE_MAX)
    .default(CONTRACT_LANE_PAGE_SIZE),
  offset: z.coerce.number().int().min(0).default(0),
  sort: z.enum(CONTRACT_LANE_SORTS).optional(),
  dir: z.enum(["asc", "desc"]).default("asc"),
})

function handleError(err: unknown) {
  if (err instanceof CatalogServiceError) {
    return {
      status: err.code === "not_found" ? 404 : 400,
      body: { error: err.code, message: err.message },
    } as const
  }
  throw err
}

export class ContractsController {
  constructor(
    private readonly manager: CatalogManager,
    private readonly permissions: PermissionChecker
  ) {}

  routes(): Hono {
    const app = new Hono()

    app.get(
      "/contracts",
      hasPermission(this.permissions, "quotes:read"),
      async (c) => {
        const membership = parseMembershipFromHeaders(c.req.raw.headers)
        if (!membership) return c.json({ error: "no_organization" }, 400)
        const items = await this.manager.listContracts(
          membership.organizationId,
          {
            q: c.req.query("q") ?? undefined,
            status: c.req.query("status") ?? undefined,
            mode: c.req.query("mode") ?? undefined,
            carrier: c.req.query("carrier") ?? undefined,
          }
        )
        return c.json({ items })
      }
    )

    app.post(
      "/contracts",
      hasPermission(this.permissions, "quotes:write"),
      async (c) => {
        const membership = parseMembershipFromHeaders(c.req.raw.headers)
        if (!membership) return c.json({ error: "no_organization" }, 400)
        try {
          const body = writeSchema.parse(await c.req.json().catch(() => ({})))
          const item = await this.manager.createContract(
            membership.organizationId,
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
      "/contracts/:id/lanes",
      hasPermission(this.permissions, "quotes:read"),
      async (c) => {
        const membership = parseMembershipFromHeaders(c.req.raw.headers)
        if (!membership) return c.json({ error: "no_organization" }, 400)
        const parsed = laneListSchema.safeParse({
          limit: c.req.query("limit") ?? CONTRACT_LANE_PAGE_SIZE,
          offset: c.req.query("offset") ?? 0,
          sort: c.req.query("sort") || undefined,
          dir: c.req.query("dir") || undefined,
        })
        if (!parsed.success) {
          return c.json(
            { error: "invalid", message: "Invalid lane list query" },
            400
          )
        }
        try {
          return c.json(
            await this.manager.listContractLanes(
              membership.organizationId,
              c.req.param("id"),
              parsed.data
            )
          )
        } catch (err) {
          const handled = handleError(err)
          return c.json(handled.body, handled.status)
        }
      }
    )

    app.get(
      "/contracts/:id",
      hasPermission(this.permissions, "quotes:read"),
      async (c) => {
        const membership = parseMembershipFromHeaders(c.req.raw.headers)
        if (!membership) return c.json({ error: "no_organization" }, 400)
        try {
          return c.json(
            await this.manager.getContract(
              membership.organizationId,
              c.req.param("id")
            )
          )
        } catch (err) {
          const handled = handleError(err)
          return c.json(handled.body, handled.status)
        }
      }
    )

    app.put(
      "/contracts/:id",
      hasPermission(this.permissions, "quotes:write"),
      async (c) => {
        const membership = parseMembershipFromHeaders(c.req.raw.headers)
        if (!membership) return c.json({ error: "no_organization" }, 400)
        try {
          const body = writeSchema.parse(await c.req.json().catch(() => ({})))
          return c.json(
            await this.manager.updateContract(
              membership.organizationId,
              c.req.param("id"),
              body
            )
          )
        } catch (err) {
          const handled = handleError(err)
          return c.json(handled.body, handled.status)
        }
      }
    )

    app.delete(
      "/contracts/:id",
      hasPermission(this.permissions, "quotes:write"),
      async (c) => {
        const membership = parseMembershipFromHeaders(c.req.raw.headers)
        if (!membership) return c.json({ error: "no_organization" }, 400)
        try {
          await this.manager.deleteContract(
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
