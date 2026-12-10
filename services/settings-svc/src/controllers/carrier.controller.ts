import {
  parseMembershipFromHeaders,
  parseUserFromHeaders,
} from "@workspace/auth"
import { Hono } from "hono"
import { z } from "zod"

import type { CarrierManager } from "../managers/carrier.manager"
import { CarrierServiceError } from "../services/carrier.service"

const setCredentialsSchema = z.object({
  username: z.string().trim().min(1, "Username is required"),
  password: z.string().min(1, "Password is required"),
})

export class CarrierController {
  constructor(private readonly manager: CarrierManager) {}

  routes(): Hono {
    const app = new Hono()

    app.get("/carriers", async (c) => {
      const user = parseUserFromHeaders(c.req.raw.headers)
      const membership = parseMembershipFromHeaders(c.req.raw.headers)
      if (!user) {
        return c.json({ error: "unauthorized" }, 401)
      }
      if (!membership) {
        return c.json(
          { error: "no_organization", message: "Select an organization" },
          400
        )
      }

      const carriers = await this.manager.listCarriers(
        membership.organizationId
      )
      return c.json({ carriers })
    })

    app.put("/carriers/:slug", async (c) => {
      const user = parseUserFromHeaders(c.req.raw.headers)
      const membership = parseMembershipFromHeaders(c.req.raw.headers)
      if (!user) {
        return c.json({ error: "unauthorized" }, 401)
      }
      if (!membership) {
        return c.json(
          { error: "no_organization", message: "Select an organization" },
          400
        )
      }

      const parsed = setCredentialsSchema.safeParse(await c.req.json())
      if (!parsed.success) {
        return c.json(
          {
            error: "invalid_body",
            message: parsed.error.issues[0]?.message ?? "Invalid body",
          },
          400
        )
      }

      try {
        const carrier = await this.manager.setCredentials({
          organizationId: membership.organizationId,
          userId: user.id,
          slug: c.req.param("slug"),
          credentials: parsed.data,
        })
        return c.json(carrier)
      } catch (err) {
        if (err instanceof CarrierServiceError) {
          return c.json({ error: err.code, message: err.message }, 404)
        }
        throw err
      }
    })

    app.delete("/carriers/:slug", async (c) => {
      const user = parseUserFromHeaders(c.req.raw.headers)
      const membership = parseMembershipFromHeaders(c.req.raw.headers)
      if (!user) {
        return c.json({ error: "unauthorized" }, 401)
      }
      if (!membership) {
        return c.json(
          { error: "no_organization", message: "Select an organization" },
          400
        )
      }

      try {
        const carrier = await this.manager.clearCredentials({
          organizationId: membership.organizationId,
          slug: c.req.param("slug"),
        })
        return c.json(carrier)
      } catch (err) {
        if (err instanceof CarrierServiceError) {
          return c.json({ error: err.code, message: err.message }, 404)
        }
        throw err
      }
    })

    return app
  }
}
