import type { PermissionChecker } from "@workspace/auth"
import type { Db } from "@workspace/db"
import { Hono } from "hono"
import { cors } from "hono/cors"
import { logger } from "hono/logger"

import { HealthController } from "./controllers/health.controller"
import { PackCatalogController } from "./controllers/pack-catalog.controller"
import { QuoteController } from "./controllers/quote.controller"
import { PackCatalogDao } from "./dao/pack-catalog.dao"
import { QuoteDao } from "./dao/quote.dao"
import { PackCatalogManager } from "./managers/pack-catalog.manager"
import { QuoteManager } from "./managers/quote.manager"
import { PackCatalogService } from "./services/pack-catalog.service"
import { QuoteService } from "./services/quote.service"

export type QuotesSvcOptions = {
  permissions: PermissionChecker
  db: Db
}

export function createQuotesSvcApp(options: QuotesSvcOptions) {
  const quoteManager = new QuoteManager(
    new QuoteService(new QuoteDao(options.db))
  )
  const packCatalogManager = new PackCatalogManager(
    new PackCatalogService(new PackCatalogDao(options.db, "quote"))
  )
  const healthController = new HealthController("pathology-quotes-svc")
  const quoteController = new QuoteController(quoteManager, options.permissions)
  const packCatalogController = new PackCatalogController(
    packCatalogManager,
    options.permissions
  )

  const app = new Hono()
  app.use("*", logger())
  app.use(
    "*",
    cors({
      origin: [
        "http://localhost:5120",
        "http://localhost:5124",
        "http://localhost:5200",
      ],
      credentials: true,
    })
  )
  app.route("/", healthController.routes())
  app.route("/", quoteController.routes())
  app.route("/", packCatalogController.routes())
  return app
}
