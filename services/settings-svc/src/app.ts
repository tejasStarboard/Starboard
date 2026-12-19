import { createDrizzlePermissionChecker } from "@workspace/auth"
import type { StoragePort } from "@workspace/storage"
import type { Db } from "@workspace/db"
import type { VaultPort } from "@workspace/vault"
import { Hono } from "hono"
import { cors } from "hono/cors"
import { logger } from "hono/logger"

import { CarrierController } from "./controllers/carrier.controller"
import { CompanyController } from "./controllers/company.controller"
import { EchoController } from "./controllers/echo.controller"
import { HealthController } from "./controllers/health.controller"
import { MemberController } from "./controllers/member.controller"
import { ProfileController } from "./controllers/profile.controller"
import { CarrierDao } from "./dao/carrier.dao"
import { CompanyDao } from "./dao/company.dao"
import { MemberDao } from "./dao/member.dao"
import { ProfileDao } from "./dao/profile.dao"
import { InMemoryEchoDao } from "./dao/in-memory-echo.dao"
import { CarrierManager } from "./managers/carrier.manager"
import { CompanyManager } from "./managers/company.manager"
import { EchoManager } from "./managers/echo.manager"
import { MemberManager } from "./managers/member.manager"
import { ProfileManager } from "./managers/profile.manager"
import { CarrierService } from "./services/carrier.service"
import { CompanyService } from "./services/company.service"
import { EchoService } from "./services/echo.service"
import { MemberService } from "./services/member.service"
import { ProfileService } from "./services/profile.service"

export type SettingsSvcDeps = {
  healthController: HealthController
  echoController: EchoController
  profileController: ProfileController | null
  companyController: CompanyController | null
  carrierController: CarrierController | null
  memberController: MemberController | null
}

export type CreateSettingsSvcDepsOptions = {
  db?: Db
  storage?: StoragePort
  vault?: VaultPort
}

/** Composition root: Controller → Manager → Service → DAO. */
export function createSettingsSvcDeps(
  options: CreateSettingsSvcDepsOptions = {}
): SettingsSvcDeps {
  const dao = new InMemoryEchoDao()
  const echoService = new EchoService(dao, "settings-svc")
  const echoManager = new EchoManager(echoService)

  const profileController =
    options.db && options.storage
      ? new ProfileController(
          new ProfileManager(
            new ProfileService(
              new ProfileDao(options.db),
              options.storage
            )
          )
        )
      : null

  const companyController =
    options.db && options.storage
      ? new CompanyController(
          new CompanyManager(
            new CompanyService(
              new CompanyDao(options.db),
              options.storage
            )
          )
        )
      : null

  const carrierController =
    options.db && options.vault
      ? new CarrierController(
          new CarrierManager(
            new CarrierService(new CarrierDao(options.db), options.vault)
          )
        )
      : null

  const memberController = options.db
    ? new MemberController(
        new MemberManager(
          new MemberService(
            new MemberDao(options.db),
            options.storage ?? null
          )
        ),
        createDrizzlePermissionChecker(options.db)
      )
    : null

  return {
    healthController: new HealthController("settings-svc"),
    echoController: new EchoController(echoManager),
    profileController,
    companyController,
    carrierController,
    memberController,
  }
}

export class SettingsSvcApplication {
  constructor(private readonly deps: SettingsSvcDeps) {}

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
    if (this.deps.profileController) {
      app.route("/", this.deps.profileController.routes())
    }
    if (this.deps.companyController) {
      app.route("/", this.deps.companyController.routes())
    }
    if (this.deps.carrierController) {
      app.route("/", this.deps.carrierController.routes())
    }
    if (this.deps.memberController) {
      app.route("/", this.deps.memberController.routes())
    }

    return app
  }
}

export function createSettingsSvcApp(
  options: CreateSettingsSvcDepsOptions = {}
) {
  return new SettingsSvcApplication(createSettingsSvcDeps(options)).createApp()
}
