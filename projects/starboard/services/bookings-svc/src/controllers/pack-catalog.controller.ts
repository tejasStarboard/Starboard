import {
  hasPermission,
  parseMembershipFromHeaders,
  type PermissionChecker,
} from "@workspace/auth"
import { Hono } from "hono"

import type { PackCatalogManager } from "../managers/pack-catalog.manager"
import { PackCatalogServiceError } from "../services/pack-catalog.service"

export class PackCatalogController {
  constructor(
    private readonly manager: PackCatalogManager,
    private readonly permissions: PermissionChecker
  ) {}

  routes(): Hono {
    const app = new Hono()

    app.get(
      "/packs",
      hasPermission(this.permissions, "quotes:read"),
      async (c) => {
        const membership = parseMembershipFromHeaders(c.req.raw.headers)
        if (!membership) return c.json({ error: "no_organization" }, 400)
        const items = await this.manager.listInstalled(
          membership.organizationId
        )
        return c.json({ items })
      }
    )

    app.get(
      "/packs/installed",
      hasPermission(this.permissions, "quotes:read"),
      async (c) => {
        const membership = parseMembershipFromHeaders(c.req.raw.headers)
        if (!membership) return c.json({ error: "no_organization" }, 400)
        const pack = await this.manager.getInstalled(membership.organizationId)
        return c.json(pack)
      }
    )

    app.get(
      "/packs/:packId",
      hasPermission(this.permissions, "quotes:read"),
      async (c) => {
        const membership = parseMembershipFromHeaders(c.req.raw.headers)
        if (!membership) return c.json({ error: "no_organization" }, 400)
        try {
          const pack = await this.manager.getPack(
            membership.organizationId,
            c.req.param("packId")
          )
          return c.json(pack)
        } catch (err) {
          if (
            err instanceof PackCatalogServiceError &&
            err.code === "not_found"
          ) {
            return c.json({ error: "not_found", message: err.message }, 404)
          }
          throw err
        }
      }
    )

    return app
  }
}
