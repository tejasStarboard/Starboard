import type { PermissionChecker } from "@workspace/auth"
import type { Db } from "@workspace/db"
import { Hono } from "hono"
import { cors } from "hono/cors"
import { logger } from "hono/logger"

import { DirectoryController } from "./controllers/directory.controller"
import { EchoController } from "./controllers/echo.controller"
import { HealthController } from "./controllers/health.controller"
import { PackCatalogController } from "./controllers/pack-catalog.controller"
import { PipelineController } from "./controllers/pipeline.controller"
import { SourcingController } from "./controllers/sourcing.controller"
import { SupportController } from "./controllers/support.controller"
import { CrmDirectoryDao } from "./dao/crm-directory.dao"
import { CrmPipelineDao } from "./dao/crm-pipeline.dao"
import { CrmSourcingDao } from "./dao/crm-sourcing.dao"
import { CrmSupportDao } from "./dao/crm-support.dao"
import { InMemoryEchoDao } from "./dao/in-memory-echo.dao"
import { PackCatalogDao } from "./dao/pack-catalog.dao"
import { CrmManager } from "./managers/crm.manager"
import { EchoManager } from "./managers/echo.manager"
import { PackCatalogManager } from "./managers/pack-catalog.manager"
import { CrmDirectoryService } from "./services/crm-directory.service"
import { CrmPipelineService } from "./services/crm-pipeline.service"
import { CrmSourcingService } from "./services/crm-sourcing.service"
import { CrmSupportService } from "./services/crm-support.service"
import { EchoService } from "./services/echo.service"
import { PackCatalogService } from "./services/pack-catalog.service"

export function createCrmSvcApp(options: {
  permissions: PermissionChecker
  db: Db
}) {
  const packs = new PackCatalogService(new PackCatalogDao(options.db, "crm"))
  const directoryDao = new CrmDirectoryDao(options.db)
  const pipelineDao = new CrmPipelineDao(options.db)
  const supportDao = new CrmSupportDao(options.db)
  const sourcingDao = new CrmSourcingDao(options.db)
  const directory = new CrmDirectoryService(
    directoryDao,
    pipelineDao,
    supportDao,
    packs
  )
  const pipeline = new CrmPipelineService(pipelineDao, directory, packs)
  const support = new CrmSupportService(supportDao, directory, packs)
  const sourcing = new CrmSourcingService(sourcingDao, directory, packs)
  const manager = new CrmManager(directory, pipeline, support, sourcing)
  const echoService = new EchoService(new InMemoryEchoDao(), "crm-svc")

  const app = new Hono()
  app.use("*", logger())
  app.use(
    "*",
    cors({
      origin: ["http://localhost:5100", "http://localhost:5200"],
      credentials: true,
    })
  )
  app.route("/", new HealthController("crm-svc").routes())
  app.route("/", new EchoController(new EchoManager(echoService)).routes())
  app.route(
    "/",
    new PackCatalogController(
      new PackCatalogManager(packs),
      options.permissions
    ).routes()
  )
  app.route("/", new DirectoryController(manager, options.permissions).routes())
  app.route("/", new PipelineController(manager, options.permissions).routes())
  app.route("/", new SupportController(manager, options.permissions).routes())
  app.route("/", new SourcingController(manager, options.permissions).routes())
  return app
}
