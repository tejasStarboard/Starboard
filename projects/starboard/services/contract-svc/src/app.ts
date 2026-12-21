import type { PermissionChecker } from "@workspace/auth"
import type { Db } from "@workspace/db"
import { Hono } from "hono"
import { cors } from "hono/cors"
import { logger } from "hono/logger"

import { ContractsController } from "./controllers/contracts.controller"
import { EchoController } from "./controllers/echo.controller"
import { HealthController } from "./controllers/health.controller"
import { PackCatalogController } from "./controllers/pack-catalog.controller"
import { RatesController } from "./controllers/rates.controller"
import { CatalogItemListDao } from "./dao/catalog-item-list.dao"
import { CatalogItemWriteDao } from "./dao/catalog-item-write.dao"
import { CatalogRateSearchDao } from "./dao/catalog-rate-search.dao"
import { InMemoryEchoDao } from "./dao/in-memory-echo.dao"
import { PackCatalogDao } from "./dao/pack-catalog.dao"
import { CatalogManager } from "./managers/catalog.manager"
import { EchoManager } from "./managers/echo.manager"
import { PackCatalogManager } from "./managers/pack-catalog.manager"
import { RatesManager } from "./managers/rates.manager"
import { CatalogService } from "./services/catalog.service"
import { EchoService } from "./services/echo.service"
import { PackCatalogService } from "./services/pack-catalog.service"
import { RatesService } from "./services/rates.service"

export function createContractSvcApp(options: {
  permissions: PermissionChecker
  db: Db
}) {
  const packs = new PackCatalogService(
    new PackCatalogDao(options.db, "catalog")
  )
  const catalog = new CatalogService(
    new CatalogItemListDao(options.db),
    new CatalogItemWriteDao(options.db),
    packs
  )
  const rates = new RatesService(new CatalogRateSearchDao(options.db), packs)
  const echoService = new EchoService(new InMemoryEchoDao(), "contract-svc")

  const app = new Hono()
  app.use("*", logger())
  app.use(
    "*",
    cors({
      origin: ["http://localhost:5100", "http://localhost:5200"],
      credentials: true,
    })
  )
  app.route("/", new HealthController("contract-svc").routes())
  app.route("/", new EchoController(new EchoManager(echoService)).routes())
  app.route(
    "/",
    new PackCatalogController(
      new PackCatalogManager(packs),
      options.permissions
    ).routes()
  )
  app.route(
    "/",
    new ContractsController(
      new CatalogManager(catalog),
      options.permissions
    ).routes()
  )
  app.route(
    "/",
    new RatesController(new RatesManager(rates), options.permissions).routes()
  )
  return app
}
