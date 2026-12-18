import { Hono } from "hono"
import { cors } from "hono/cors"
import { logger } from "hono/logger"

import { EchoController } from "./controllers/echo.controller"
import { HealthController } from "./controllers/health.controller"
import { RatesController } from "./controllers/rates.controller"
import { InMemoryEchoDao } from "./dao/in-memory-echo.dao"
import { InMemoryRatesDao } from "./dao/in-memory-rates.dao"
import { EchoManager } from "./managers/echo.manager"
import { RatesManager } from "./managers/rates.manager"
import { EchoService } from "./services/echo.service"
import { RatesService } from "./services/rates.service"

export type RateManagementSvcDeps = {
  healthController: HealthController
  echoController: EchoController
  ratesController: RatesController
}

/** Composition root: Controller → Manager → Service → DAO. */
export function createRateManagementSvcDeps(): RateManagementSvcDeps {
  const echoService = new EchoService(
    new InMemoryEchoDao(),
    "rate-management-svc"
  )
  const ratesService = new RatesService(new InMemoryRatesDao())

  return {
    healthController: new HealthController("rate-management-svc"),
    echoController: new EchoController(new EchoManager(echoService)),
    ratesController: new RatesController(new RatesManager(ratesService)),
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
    app.route("/", this.deps.ratesController.routes())

    return app
  }
}

export function createRateManagementSvcApp() {
  return new RateManagementSvcApplication().createApp()
}
