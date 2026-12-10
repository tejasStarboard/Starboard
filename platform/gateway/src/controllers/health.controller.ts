import { Hono } from "hono"

import type { HealthManager } from "../managers/health.manager"
import type { GatewayHonoEnv } from "../types"

export class HealthController {
  constructor(private readonly manager: HealthManager) {}

  routes(): Hono<GatewayHonoEnv> {
    const app = new Hono<GatewayHonoEnv>()
    app.get("/health", (c) => c.json(this.manager.getHealth()))
    return app
  }
}
