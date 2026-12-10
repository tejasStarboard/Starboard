import { Hono } from "hono"
import { cors } from "hono/cors"
import { logger } from "hono/logger"

import { EchoController } from "./controllers/echo.controller"
import { HealthController } from "./controllers/health.controller"
import { InMemoryEchoDao } from "./dao/in-memory-echo.dao"
import { EchoManager } from "./managers/echo.manager"
import { EchoService } from "./services/echo.service"

export type RateManagementSvcDeps = {
  healthController: HealthController
  echoController: EchoController
}

/** Composition root: Controller → Manager → Service → DAO. */
export function createRateManagementSvcDeps(): RateManagementSvcDeps {
  const dao = new InMemoryEchoDao()
  const echoService = new EchoService(dao, "rate-management-svc")
  const echoManager = new EchoManager(echoService)

  return {
    healthController: new HealthController("rate-management-svc"),
    echoController: new EchoController(echoManager),
  }
}

export class RateManagementSvcApplication {
  constructor(
    private readonly deps: RateManagementSvcDeps = createRateManagementSvcDeps()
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

export function createRateManagementSvcApp() {
  return new RateManagementSvcApplication().createApp()
}
