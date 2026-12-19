import {
  parseMembershipFromHeaders,
  parseUserFromHeaders,
} from "@workspace/auth"
import { Hono } from "hono"
import { z } from "zod"

import type { CompanyUpdate } from "../dao/company.dao"
import type { CompanyManager } from "../managers/company.manager"
import { CompanyServiceError } from "../services/company.service"

const optionalText = z.string().trim()

const updateCompanySchema = z
  .object({
    name: z.string().trim().min(1, "Company name is required").optional(),
    legalName: optionalText.optional(),
    website: optionalText
      .refine(
        (value) => value === "" || z.url().safeParse(value).success,
        "Enter a valid URL"
      )
      .optional(),
    phone: optionalText.optional(),
    taxId: optionalText.optional(),
    addressLine1: optionalText.optional(),
    addressLine2: optionalText.optional(),
    zip: optionalText.optional(),
    city: optionalText.optional(),
    state: optionalText.optional(),
    country: z.string().trim().min(1, "Country is required").optional(),
  })
  .refine((value) => Object.keys(value).length > 0, {
    message: "No changes to save",
  })

function emptyToNull(value: string): string | null {
  const trimmed = value.trim()
  return trimmed === "" ? null : trimmed
}

type UpdateCompanyBody = z.infer<typeof updateCompanySchema>

function toPatch(body: UpdateCompanyBody): CompanyUpdate {
  const patch: CompanyUpdate = {}
  if (body.name !== undefined) patch.name = body.name
  if (body.legalName !== undefined)
    patch.legalName = emptyToNull(body.legalName)
  if (body.website !== undefined) patch.website = emptyToNull(body.website)
  if (body.phone !== undefined) patch.phone = emptyToNull(body.phone)
  if (body.taxId !== undefined) patch.taxId = emptyToNull(body.taxId)
  if (body.addressLine1 !== undefined) {
    patch.addressLine1 = emptyToNull(body.addressLine1)
  }
  if (body.addressLine2 !== undefined) {
    patch.addressLine2 = emptyToNull(body.addressLine2)
  }
  if (body.zip !== undefined) patch.zip = emptyToNull(body.zip)
  if (body.city !== undefined) patch.city = emptyToNull(body.city)
  if (body.state !== undefined) patch.state = emptyToNull(body.state)
  if (body.country !== undefined) patch.country = body.country
  return patch
}

export class CompanyController {
  constructor(private readonly manager: CompanyManager) {}

  routes(): Hono {
    const app = new Hono()

    app.get("/company", async (c) => {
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

      const company = await this.manager.getCompany(membership.organizationId)
      if (!company) {
        return c.json({ error: "not_found" }, 404)
      }
      return c.json(company)
    })

    app.put("/company", async (c) => {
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

      const parsed = updateCompanySchema.safeParse(await c.req.json())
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
        const company = await this.manager.updateCompany(
          membership.organizationId,
          toPatch(parsed.data)
        )
        return c.json(company)
      } catch (err) {
        if (err instanceof CompanyServiceError) {
          const status = err.code === "not_found" ? 404 : 400
          return c.json({ error: err.code, message: err.message }, status)
        }
        throw err
      }
    })

    app.put("/company/logo", async (c) => {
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

      const body = await c.req.parseBody()
      const file = body.file
      if (!(file instanceof File)) {
        return c.json(
          { error: "invalid_file", message: "Expected file field" },
          400
        )
      }

      const bytes = new Uint8Array(await file.arrayBuffer())
      const contentType = file.type || "application/octet-stream"

      try {
        const company = await this.manager.uploadLogo({
          organizationId: membership.organizationId,
          bytes,
          contentType,
        })
        return c.json(company)
      } catch (err) {
        if (err instanceof CompanyServiceError) {
          const status = err.code === "not_found" ? 404 : 400
          return c.json({ error: err.code, message: err.message }, status)
        }
        throw err
      }
    })

    app.delete("/company/logo", async (c) => {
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
        const company = await this.manager.removeLogo(membership.organizationId)
        return c.json(company)
      } catch (err) {
        if (err instanceof CompanyServiceError) {
          const status = err.code === "not_found" ? 404 : 400
          return c.json({ error: err.code, message: err.message }, status)
        }
        throw err
      }
    })

    return app
  }
}
