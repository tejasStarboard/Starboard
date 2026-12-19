import { Hono } from "hono"
import { cors } from "hono/cors"
import { logger } from "hono/logger"

import { EchoController } from "./controllers/echo.controller"
import { HealthController } from "./controllers/health.controller"
import { InMemoryEchoDao } from "./dao/in-memory-echo.dao"
import { EchoManager } from "./managers/echo.manager"
import { EchoService } from "./services/echo.service"

export type AnalyticsSvcDeps = {
  healthController: HealthController
  echoController: EchoController
}

/** Composition root: Controller → Manager → Service → DAO. */
export function createAnalyticsSvcDeps(): AnalyticsSvcDeps {
  const dao = new InMemoryEchoDao()
  const echoService = new EchoService(dao, "analytics-svc")
  const echoManager = new EchoManager(echoService)

  return {
    healthController: new HealthController("analytics-svc"),
    echoController: new EchoController(echoManager),
  }
}

export class AnalyticsSvcApplication {
  constructor(
    private readonly deps: AnalyticsSvcDeps = createAnalyticsSvcDeps()
  ) {}

  createApp(): Hono {
    const app = new Hono()

    app.use("*", logger())
    app.use(
      "*",
      cors({
        origin: ["http://localhost:5100", "http://localhost:5200"],
        credentials: true,
      })
    )

    app.route("/", this.deps.healthController.routes())
    app.route("/", this.deps.echoController.routes())

    return app
  }
}

export function createAnalyticsSvcApp() {
  return new AnalyticsSvcApplication().createApp()
}
