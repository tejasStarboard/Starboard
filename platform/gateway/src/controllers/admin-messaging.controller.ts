import { announcements, banners, type Db } from "@workspace/db"
import { desc, eq } from "drizzle-orm"
import { Hono } from "hono"
import { z } from "zod"

import { AppError } from "../errors"
import type { SessionManager } from "../managers/session.manager"
import type { GatewayHonoEnv } from "../types"

const bannerSchema = z.object({
  message: z.string(),
  enabled: z.boolean(),
})

const announcementSchema = z.object({
  title: z.string().min(1),
  body: z.string().min(1),
  publishedAt: z.string().datetime().nullable().optional(),
})

export class AdminMessagingController {
  constructor(
    private readonly db: Db,
    private readonly sessions: SessionManager
  ) {}

  routes(): Hono<GatewayHonoEnv> {
    const app = new Hono<GatewayHonoEnv>()

    app.use("*", async (c, next) => {
      const session = await this.sessions.getSession(c.req.raw.headers)
      if (!session?.isSuperAdmin) {
        throw new AppError({
          status: 401,
          code: "unauthorized",
          publicMessage: "Superadmin session required",
        })
      }
      await next()
    })

    app.get("/banner", async (c) => {
      const [row] = await this.db
        .select()
        .from(banners)
        .where(eq(banners.key, "site"))
        .limit(1)
      return c.json(
        row ?? { key: "site", message: "", enabled: false, updatedAt: null }
      )
    })

    app.put("/banner", async (c) => {
      const body = bannerSchema.parse(await c.req.json())
      const [row] = await this.db
        .insert(banners)
        .values({
          key: "site",
          message: body.message,
          enabled: body.enabled,
          updatedAt: new Date(),
        })
        .onConflictDoUpdate({
          target: banners.key,
          set: {
            message: body.message,
            enabled: body.enabled,
            updatedAt: new Date(),
          },
        })
        .returning()
      return c.json(row)
    })

    app.get("/announcements", async (c) => {
      const items = await this.db
        .select()
        .from(announcements)
        .orderBy(desc(announcements.createdAt))
      return c.json({ items })
    })

    app.post("/announcements", async (c) => {
      const body = announcementSchema.parse(await c.req.json())
      const [row] = await this.db
        .insert(announcements)
        .values({
          title: body.title,
          body: body.body,
          publishedAt: body.publishedAt ? new Date(body.publishedAt) : null,
        })
        .returning()
      return c.json(row, 201)
    })

    app.put("/announcements/:id", async (c) => {
      const body = announcementSchema.parse(await c.req.json())
      const [row] = await this.db
        .update(announcements)
        .set({
          title: body.title,
          body: body.body,
          publishedAt: body.publishedAt ? new Date(body.publishedAt) : null,
          updatedAt: new Date(),
        })
        .where(eq(announcements.id, c.req.param("id")))
        .returning()
      if (!row) {
        throw new AppError({
          status: 404,
          code: "not_found",
          publicMessage: "Announcement not found",
        })
      }
      return c.json(row)
    })

    app.delete("/announcements/:id", async (c) => {
      const deleted = await this.db
        .delete(announcements)
        .where(eq(announcements.id, c.req.param("id")))
        .returning({ id: announcements.id })
      if (!deleted.length) {
        throw new AppError({
          status: 404,
          code: "not_found",
          publicMessage: "Announcement not found",
        })
      }
      return c.json({ ok: true })
    })

    return app
  }
}
