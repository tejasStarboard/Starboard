import { Hono } from "hono"
import { cors } from "hono/cors"
import { logger } from "hono/logger"

import { EchoController } from "./controllers/echo.controller"
import { HealthController } from "./controllers/health.controller"
import { OffersController } from "./controllers/offers.controller"
import { InMemoryEchoDao } from "./dao/in-memory-echo.dao"
import { InMemoryOffersDao } from "./dao/in-memory-offers.dao"
import { EchoManager } from "./managers/echo.manager"
import { OffersManager } from "./managers/offers.manager"
import { EchoService } from "./services/echo.service"
import { OffersService } from "./services/offers.service"

export type NetworkSvcDeps = {
  healthController: HealthController
  echoController: EchoController
  offersController: OffersController
}

/** Composition root: Controller → Manager → Service → DAO. */
export function createNetworkSvcDeps(): NetworkSvcDeps {
  const echoService = new EchoService(new InMemoryEchoDao(), "network-svc")
  const offersService = new OffersService(new InMemoryOffersDao())

  return {
    healthController: new HealthController("network-svc"),
    echoController: new EchoController(new EchoManager(echoService)),
    offersController: new OffersController(new OffersManager(offersService)),
  }
}

export class NetworkSvcApplication {
  constructor(private readonly deps: NetworkSvcDeps = createNetworkSvcDeps()) {}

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
    app.route("/", this.deps.offersController.routes())

    return app
  }
}

export function createNetworkSvcApp() {
  return new NetworkSvcApplication().createApp()
}
