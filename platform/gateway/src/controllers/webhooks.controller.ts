import type { BillingPort } from "@workspace/billing"
import { Hono } from "hono"

import type { GatewayHonoEnv } from "../types"

export class WebhooksController {
  constructor(private readonly billing: BillingPort) {}

  routes(): Hono<GatewayHonoEnv> {
    const app = new Hono<GatewayHonoEnv>()

    app.post("/stripe", async (c) => {
      const signature = c.req.header("stripe-signature") ?? ""
      const rawBody = await c.req.text()
      try {
        const event = await this.billing.constructWebhookEvent(
          rawBody,
          signature
        )
        const result = await this.billing.handleWebhookEvent(event)
        return c.json({ ok: true, handled: result.handled, id: event.id })
      } catch (err) {
        const message = err instanceof Error ? err.message : "webhook_error"
        return c.json({ error: "invalid_webhook", message }, 400)
      }
    })

    return app
  }
}
