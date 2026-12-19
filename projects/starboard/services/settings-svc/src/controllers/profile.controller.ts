import { parseUserFromHeaders } from "@workspace/auth"
import { Hono } from "hono"
import { z } from "zod"

import type { ProfileUpdate } from "../dao/profile.dao"
import type { ProfileManager } from "../managers/profile.manager"
import { ProfileServiceError } from "../services/profile.service"

const updateProfileSchema = z
  .object({
    name: z.string().trim().min(1, "Display name is required").optional(),
    timezone: z.string().trim().min(1, "Timezone is required").optional(),
    weekStartsOn: z.enum(["monday", "sunday"]).optional(),
    notifyQuotes: z.boolean().optional(),
    notifyTeam: z.boolean().optional(),
    notifyProduct: z.boolean().optional(),
  })
  .refine((value) => Object.keys(value).length > 0, {
    message: "No changes to save",
  })

type UpdateProfileBody = z.infer<typeof updateProfileSchema>

function toPatch(body: UpdateProfileBody): ProfileUpdate {
  const patch: ProfileUpdate = {}
  if (body.name !== undefined) patch.name = body.name
  if (body.timezone !== undefined) patch.timezone = body.timezone
  if (body.weekStartsOn !== undefined) patch.weekStartsOn = body.weekStartsOn
  if (body.notifyQuotes !== undefined) patch.notifyQuotes = body.notifyQuotes
  if (body.notifyTeam !== undefined) patch.notifyTeam = body.notifyTeam
  if (body.notifyProduct !== undefined) patch.notifyProduct = body.notifyProduct
  return patch
}

export class ProfileController {
  constructor(private readonly manager: ProfileManager) {}

  routes(): Hono {
    const app = new Hono()

    app.get("/profile", async (c) => {
      const user = parseUserFromHeaders(c.req.raw.headers)
      if (!user) {
        return c.json({ error: "unauthorized" }, 401)
      }

      const profile = await this.manager.getProfile(user.id)
      if (!profile) {
        return c.json({ error: "not_found" }, 404)
      }
      return c.json(profile)
    })

    app.put("/profile", async (c) => {
      const user = parseUserFromHeaders(c.req.raw.headers)
      if (!user) {
        return c.json({ error: "unauthorized" }, 401)
      }

      const parsed = updateProfileSchema.safeParse(await c.req.json())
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
        const profile = await this.manager.updateProfile(
          user.id,
          toPatch(parsed.data)
        )
        return c.json(profile)
      } catch (err) {
        if (err instanceof ProfileServiceError) {
          const status = err.code === "not_found" ? 404 : 400
          return c.json({ error: err.code, message: err.message }, status)
        }
        throw err
      }
    })

    app.put("/profile/avatar", async (c) => {
      const user = parseUserFromHeaders(c.req.raw.headers)
      if (!user) {
        return c.json({ error: "unauthorized" }, 401)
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
        const profile = await this.manager.uploadAvatar({
          userId: user.id,
          bytes,
          contentType,
        })
        return c.json(profile)
      } catch (err) {
        if (err instanceof ProfileServiceError) {
          const status = err.code === "not_found" ? 404 : 400
          return c.json({ error: err.code, message: err.message }, status)
        }
        throw err
      }
    })

    app.delete("/profile/avatar", async (c) => {
      const user = parseUserFromHeaders(c.req.raw.headers)
      if (!user) {
        return c.json({ error: "unauthorized" }, 401)
      }

      try {
        const profile = await this.manager.removeAvatar(user.id)
        return c.json(profile)
      } catch (err) {
        if (err instanceof ProfileServiceError) {
          const status = err.code === "not_found" ? 404 : 400
          return c.json({ error: err.code, message: err.message }, status)
        }
        throw err
      }
    })

    return app
  }
}
