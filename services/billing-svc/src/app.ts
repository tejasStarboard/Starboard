import { Hono } from "hono"
import { cors } from "hono/cors"
import { logger } from "hono/logger"

import { EchoController } from "./controllers/echo.controller"
import { HealthController } from "./controllers/health.controller"
import { InMemoryEchoDao } from "./dao/in-memory-echo.dao"
import { EchoManager } from "./managers/echo.manager"
import { EchoService } from "./services/echo.service"

export type BillingSvcDeps = {
  healthController: HealthController
  echoController: EchoController
}

/** Composition root: Controller → Manager → Service → DAO. */
export function createBillingSvcDeps(): BillingSvcDeps {
  const dao = new InMemoryEchoDao()
  const echoService = new EchoService(dao, "billing-svc")
  const echoManager = new EchoManager(echoService)

  return {
    healthController: new HealthController("billing-svc"),
    echoController: new EchoController(echoManager),
  }
}

export class BillingSvcApplication {
  constructor(private readonly deps: BillingSvcDeps = createBillingSvcDeps()) {}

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

export function createBillingSvcApp() {
  return new BillingSvcApplication().createApp()
}
