import { webhookDeliveries, webhookEndpoints, type Db } from "@workspace/db"
import type { WebhooksPort } from "@workspace/webhooks"
import { Hono } from "hono"
import { z } from "zod"

import { AppError } from "../errors"
import type { SessionManager } from "../managers/session.manager"
import type { GatewayHonoEnv } from "../types"

const deliverSchema = z.object({
  url: z.string().url(),
  event: z.string().min(1),
  payload: z.record(z.string(), z.unknown()).default({}),
  secret: z.string().optional(),
  endpointId: z.string().uuid().optional(),
})

const endpointSchema = z.object({
  orgId: z.string().min(1),
  url: z.string().url(),
  secret: z.string().min(8),
})

type EndpointInput = z.infer<typeof endpointSchema>
type MemoryEndpoint = EndpointInput & { id: string }

/** Admin registry for outbound webhook endpoints + test deliver. */
export class AdminWebhooksController {
  readonly #memoryEndpoints: MemoryEndpoint[] = []

  constructor(
    private readonly webhooks: WebhooksPort,
    private readonly sessions: SessionManager,
    private readonly db: Db | null = null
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

    app.post("/endpoints", async (c) => {
      const body = endpointSchema.parse(await c.req.json())
      if (this.db) {
        const [row] = await this.db
          .insert(webhookEndpoints)
          .values({
            orgId: body.orgId,
            url: body.url,
            secret: body.secret,
          })
          .returning()
        if (!row) throw new Error("webhook_endpoint_create_failed")
        return c.json(
          {
            id: row.id,
            orgId: row.orgId,
            url: row.url,
            secret: row.secret,
          },
          201
        )
      }
      const id = crypto.randomUUID()
      this.#memoryEndpoints.push({ id, ...body })
      return c.json({ id, ...body }, 201)
    })

    app.get("/endpoints", async (c) => {
      if (this.db) {
        const rows = await this.db.select().from(webhookEndpoints)
        return c.json({
          items: rows.map((r) => ({
            id: r.id,
            orgId: r.orgId,
            url: r.url,
            secret: r.secret,
          })),
        })
      }
      return c.json({ items: this.#memoryEndpoints })
    })

    app.post("/deliver", async (c) => {
      const body = deliverSchema.parse(await c.req.json())
      const result = await this.webhooks.deliver({
        url: body.url,
        event: body.event,
        payload: body.payload as Record<string, never>,
        secret: body.secret,
      })

      if (this.db && body.endpointId) {
        await this.db.insert(webhookDeliveries).values({
          endpointId: body.endpointId,
          event: body.event,
          payload: body.payload as Record<string, never>,
          status: result.status,
          attempts: result.attempts,
          lastError: result.lastError,
        })
      }

      return c.json(result)
    })

    return app
  }
}
