import { AuditToken } from "@workspace/audit"
import { localWebOrigins } from "@workspace/config"
import { ObservabilityToken } from "@workspace/observability"
import { Hono } from "hono"
import { cors } from "hono/cors"
import { logger } from "hono/logger"

import type { GatewayModules } from "./bootstrap"
import { AiController } from "./controllers/ai.controller"
import { HealthController } from "./controllers/health.controller"
import { ProxyController } from "./controllers/proxy.controller"
import { AiManager } from "./managers/ai.manager"
import { HealthManager } from "./managers/health.manager"
import { ProxyManager } from "./managers/proxy.manager"
import { SessionManager } from "./managers/session.manager"
import { AiService } from "./services/ai.service"
import { HealthService } from "./services/health.service"
import { ProxyService } from "./services/proxy.service"
import { SessionService } from "./services/session.service"
import type { GatewayHonoEnv } from "./types"

export type GatewayDeps = {
  healthController: HealthController
  aiController: AiController
  proxyController: ProxyController
}

/** Wire Controller → Manager → Service from the composition root. */
export function createGatewayDeps(modules: GatewayModules): GatewayDeps {
  const { env, container } = modules
  const audit = container.resolve(AuditToken)

  const healthService = new HealthService(env)
  const aiService = new AiService(env, audit)
  const proxyService = new ProxyService()
  const sessionService = new SessionService(
    env.AUTH_SERVICE_URL ?? "http://localhost:5201"
  )

  const healthManager = new HealthManager(healthService)
  const aiManager = new AiManager(aiService)
  const proxyManager = new ProxyManager(proxyService)
  const sessionManager = new SessionManager(sessionService)

  return {
    healthController: new HealthController(healthManager),
    aiController: new AiController(aiManager),
    proxyController: new ProxyController(proxyManager, sessionManager, env),
  }
}

export class GatewayApplication {
  constructor(
    private readonly modules: GatewayModules,
    private readonly deps: GatewayDeps = createGatewayDeps(modules)
  ) {}

  createApp(): Hono<GatewayHonoEnv> {
    const app = new Hono<GatewayHonoEnv>()
    const observability = this.modules.container.resolve(ObservabilityToken)

    app.use("*", logger())
    app.use(
      "*",
      cors({
        origin: localWebOrigins(),
        credentials: true,
      })
    )

    app.use("*", async (c, next) => {
      const requestId = crypto.randomUUID()
      c.set("requestId", requestId)
      c.header("x-request-id", requestId)
      await next()
    })

    app.route("/", this.deps.healthController.routes())
    app.route("/ai", this.deps.aiController.routes())
    app.route("/", this.deps.proxyController.routes())

    app.onError((err, c) => {
      observability.captureException(err, {
        path: c.req.path,
      })
      return c.json({ error: "internal_error" }, 500)
    })

    return app
  }
}

export function createGatewayApp(modules: GatewayModules) {
  return new GatewayApplication(modules).createApp()
}
