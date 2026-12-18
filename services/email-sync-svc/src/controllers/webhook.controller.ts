import { Hono } from "hono"

import type { WebhookManager } from "../managers/webhook.manager"
import { graphWebhookBodySchema } from "../schemas/webhook.schemas"
import { WebhookServiceError } from "../services/webhook.service"

const PROVIDERS = new Set(["ms_graph", "graph", "microsoft"])

function normalizeProvider(raw: string): string {
  const lower = raw.trim().toLowerCase()
  if (lower === "graph" || lower === "microsoft") return "ms_graph"
  return lower
}

export class WebhookController {
  constructor(private readonly manager: WebhookManager) {}

  routes(): Hono {
    const app = new Hono()

    /**
     * MS Graph subscription validation + change notifications.
     * Path mirrors starboard: /webhook/{provider}/{mailbox}
     */
    app.all("/webhook/:provider/:mailbox", async (c) => {
      const provider = normalizeProvider(c.req.param("provider"))
      const mailbox = decodeURIComponent(c.req.param("mailbox")).toLowerCase()

      if (!PROVIDERS.has(provider) && provider !== "ms_graph") {
        return c.json({ error: "unsupported_provider" }, 400)
      }

      // Graph handshake: echo validationToken as plain text.
      const validationToken =
        c.req.query("validationToken") ?? c.req.query("validationtoken")
      if (validationToken) {
        return c.text(validationToken, 200, {
          "content-type": "text/plain",
        })
      }

      if (c.req.method !== "POST") {
        return c.json({ error: "method_not_allowed" }, 405)
      }

      const raw = await c.req.json().catch(() => ({ value: [] }))
      const body = graphWebhookBodySchema.parse(raw)

      try {
        const result = await this.manager.handleNotifications({
          provider: "ms_graph",
          emailAddress: mailbox,
          items: body.value,
        })
        // Extract continues async (inline void or worker queue).
        return c.json(
          { ok: true, accepted: result.accepted, ids: result.notificationIds },
          202
        )
      } catch (err) {
        if (err instanceof WebhookServiceError) {
          if (err.code === "mailbox_not_found") {
            return c.json({ error: "mailbox_not_found" }, 404)
          }
          return c.json({ error: "invalid", message: err.message }, 400)
        }
        throw err
      }
    })

    return app
  }
}
