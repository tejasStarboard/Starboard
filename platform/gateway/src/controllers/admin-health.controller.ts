import type { ServerEnv } from "@workspace/config"
import { Hono } from "hono"

import { AppError } from "../errors"
import type { SessionManager } from "../managers/session.manager"
import type { HealthService } from "../services/health.service"
import type { GatewayHonoEnv } from "../types"

async function probe(
  name: string,
  url: string
): Promise<{ name: string; ok: boolean; status?: number; error?: string }> {
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(3000) })
    return { name, ok: res.ok, status: res.status }
  } catch (err) {
    return {
      name,
      ok: false,
      error: err instanceof Error ? err.message : "probe_failed",
    }
  }
}

export class AdminHealthController {
  constructor(
    private readonly health: HealthService,
    private readonly sessions: SessionManager,
    private readonly env: ServerEnv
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

    app.get("/", async (c) => {
      const gateway = this.health.getHealth()
      const authUrl = `${this.env.AUTH_SERVICE_URL ?? "http://localhost:5201"}/health`
      const flagsUrl = `${this.env.FEATURE_FLAGS_SERVICE_URL ?? "http://localhost:5202"}/health`
      const [auth, flags] = await Promise.all([
        probe("auth", authUrl),
        probe("feature-flags", flagsUrl),
      ])
      return c.json({
        gateway,
        services: [auth, flags],
      })
    })

    return app
  }
}
