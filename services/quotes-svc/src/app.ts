import type { PermissionChecker } from "@workspace/auth"
import { Hono } from "hono"
import { cors } from "hono/cors"
import { logger } from "hono/logger"

import { EchoController } from "./controllers/echo.controller"
import { HealthController } from "./controllers/health.controller"
import { InMemoryEchoDao } from "./dao/in-memory-echo.dao"
import { EchoManager } from "./managers/echo.manager"
import { EchoService } from "./services/echo.service"

export type QuotesSvcDeps = {
  healthController: HealthController
  echoController: EchoController
}

export type QuotesSvcOptions = {
  permissions: PermissionChecker
}

/** Composition root: Controller → Manager → Service → DAO. */
export function createQuotesSvcDeps(
  options: QuotesSvcOptions
): QuotesSvcDeps {
  const dao = new InMemoryEchoDao()
  const echoService = new EchoService(dao, "quotes-svc")
  const echoManager = new EchoManager(echoService)

  return {
    healthController: new HealthController("quotes-svc"),
    echoController: new EchoController(echoManager, options.permissions),
  }
}

export class QuotesSvcApplication {
  constructor(private readonly deps: QuotesSvcDeps) {}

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

export function createQuotesSvcApp(options: QuotesSvcOptions) {
  return new QuotesSvcApplication(createQuotesSvcDeps(options)).createApp()
}
