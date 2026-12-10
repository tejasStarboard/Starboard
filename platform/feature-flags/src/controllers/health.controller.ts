import { Hono } from "hono"

export class HealthController {
  routes(): Hono {
    const app = new Hono()
    app.get("/health", (c) => c.json({ ok: true, service: "feature-flags" }))
    return app
  }
}
