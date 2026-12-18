import { Hono } from "hono"

export class HealthController {
  constructor(private readonly serviceName: string) {}

  routes(): Hono {
    const app = new Hono()
    app.get("/health", (c) => c.json({ ok: true, service: this.serviceName }))
    app.get("/healthz", (c) => c.json({ ok: true, service: this.serviceName }))
    return app
  }
}
