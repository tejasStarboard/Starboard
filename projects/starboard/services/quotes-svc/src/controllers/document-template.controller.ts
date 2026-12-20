import {
  hasPermission,
  parseMembershipFromHeaders,
  type PermissionChecker,
} from "@workspace/auth"
import type { TemplateDocument } from "@workspace/documents"
import { Hono } from "hono"
import { z } from "zod"

import type { DocumentTemplateManager } from "../managers/document-template.manager"
import { DocumentTemplateServiceError } from "../services/document-template.service"

const createSchema = z.object({
  name: z.string().trim().min(1),
  packKind: z.enum(["quote", "booking"]).optional(),
  packId: z.string().trim().min(1).optional(),
  document: z.unknown().optional(),
})

const updateSchema = z.object({
  name: z.string().trim().min(1).optional(),
  document: z.unknown().optional(),
})

function handleError(err: unknown) {
  if (err instanceof DocumentTemplateServiceError) {
    return {
      status: err.code === "not_found" ? (404 as const) : (400 as const),
      body: { error: err.code, message: err.message },
    }
  }
  throw err
}

export class DocumentTemplateController {
  constructor(
    private readonly manager: DocumentTemplateManager,
    private readonly permissions: PermissionChecker
  ) {}

  routes(): Hono {
    const app = new Hono()

    app.get(
      "/templates",
      hasPermission(this.permissions, "quotes:read"),
      async (c) => {
        const membership = parseMembershipFromHeaders(c.req.raw.headers)
        if (!membership) return c.json({ error: "no_organization" }, 400)
        const items = await this.manager.list(
          membership.organizationId,
          c.req.query("packKind"),
          c.req.query("packId")
        )
        return c.json({ items })
      }
    )

    app.get(
      "/templates/default",
      hasPermission(this.permissions, "quotes:read"),
      async (c) => {
        const membership = parseMembershipFromHeaders(c.req.raw.headers)
        if (!membership) return c.json({ error: "no_organization" }, 400)
        const item = await this.manager.getDefault(
          membership.organizationId,
          c.req.query("packKind"),
          c.req.query("packId")
        )
        return c.json({ item })
      }
    )

    app.post(
      "/templates",
      hasPermission(this.permissions, "quotes:write"),
      async (c) => {
        const membership = parseMembershipFromHeaders(c.req.raw.headers)
        if (!membership) return c.json({ error: "no_organization" }, 400)
        const body = createSchema.parse(await c.req.json().catch(() => ({})))
        try {
          const item = await this.manager.create(membership.organizationId, {
            name: body.name,
            packKind: body.packKind,
            packId: body.packId,
            document: body.document as TemplateDocument | undefined,
          })
          return c.json(item, 201)
        } catch (err) {
          const handled = handleError(err)
          return c.json(handled.body, handled.status)
        }
      }
    )

    app.get(
      "/templates/:id",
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

    app.put(
      "/templates/:id",
      hasPermission(this.permissions, "quotes:write"),
      async (c) => {
        const membership = parseMembershipFromHeaders(c.req.raw.headers)
        if (!membership) return c.json({ error: "no_organization" }, 400)
        const body = updateSchema.parse(await c.req.json().catch(() => ({})))
        try {
          return c.json(
            await this.manager.update(
              membership.organizationId,
              c.req.param("id"),
              {
                name: body.name,
                document: body.document as TemplateDocument | undefined,
              }
            )
          )
        } catch (err) {
          const handled = handleError(err)
          return c.json(handled.body, handled.status)
        }
      }
    )

    app.delete(
      "/templates/:id",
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

    app.post(
      "/templates/:id/duplicate",
      hasPermission(this.permissions, "quotes:write"),
      async (c) => {
        const membership = parseMembershipFromHeaders(c.req.raw.headers)
        if (!membership) return c.json({ error: "no_organization" }, 400)
        try {
          const item = await this.manager.duplicate(
            membership.organizationId,
            c.req.param("id")
          )
          return c.json(item, 201)
        } catch (err) {
          const handled = handleError(err)
          return c.json(handled.body, handled.status)
        }
      }
    )

    app.post(
      "/templates/:id/default",
      hasPermission(this.permissions, "quotes:write"),
      async (c) => {
        const membership = parseMembershipFromHeaders(c.req.raw.headers)
        if (!membership) return c.json({ error: "no_organization" }, 400)
        try {
          return c.json(
            await this.manager.markDefault(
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

    return app
  }
}
