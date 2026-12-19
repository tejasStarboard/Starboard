import { Hono } from "hono"

import type { QuoteManager } from "../managers/quote.manager"
import { internalCreateRfqSchema } from "../schemas/quote.schemas"

/**
 * Service-to-service routes (email extract → RFQ).
 * Gated by QUOTES_INTERNAL_TOKEN; not exposed through the session proxy.
 */
export class InternalController {
  constructor(
    private readonly manager: QuoteManager,
    private readonly internalToken: string | null
  ) {}

  routes(): Hono {
    const app = new Hono()

    app.post("/internal/rfqs", async (c) => {
      if (!this.internalToken) {
        return c.json({ error: "internal_disabled" }, 503)
      }
      const header = c.req.header("x-internal-token")
      if (!header || header !== this.internalToken) {
        return c.json({ error: "unauthorized" }, 401)
      }

      const body = internalCreateRfqSchema.parse(await c.req.json())
      const detail = await this.manager.createDraft({
        orgId: body.orgId,
        userId: body.userId,
        subject: body.subject ?? null,
        source: "email",
        customerNameSnapshot: body.customerNameSnapshot ?? null,
        customerEmailSnapshot: body.customerEmailSnapshot ?? null,
        displayCurrency: body.displayCurrency,
      })
      return c.json(detail, 201)
    })

    return app
  }
}
