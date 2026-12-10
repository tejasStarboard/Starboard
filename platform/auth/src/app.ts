import type { AuditPort } from "@workspace/audit"
import type { PermissionChecker } from "@workspace/auth"
import { AuthWithOpsPort } from "@workspace/auth"
import { localWebOrigins } from "@workspace/config"
import type { Db } from "@workspace/db"
import { Hono } from "hono"
import { cors } from "hono/cors"

import { AuthController } from "./controllers/auth.controller"
import { HealthController } from "./controllers/health.controller"
import { OpsController } from "./controllers/ops.controller"
import { OrgController } from "./controllers/org.controller"
import { AuthManager } from "./managers/auth.manager"
import { OrgManager } from "./managers/org.manager"
import { AuthService } from "./services/auth.service"
import { OpsService } from "./services/ops.service"
import { OrgService } from "./services/org.service"

export type AuthDeps = {
  authController: AuthController
  orgController: OrgController
  opsController: OpsController | null
  healthController: HealthController
}

export type CreateAuthAppOptions = {
  auth: AuthWithOpsPort | import("@workspace/auth").AuthPort
  db: Db
  permissions: PermissionChecker
  audit: AuditPort
  opsAuth: AuthWithOpsPort | null
  resolveUser: (
    userId: string
  ) => Promise<{ id: string; email: string; name?: string | null } | null>
  secureCookies: boolean
}

export function createAuthDeps(options: CreateAuthAppOptions): AuthDeps {
  const authService = new AuthService(options.auth)
  const authManager = new AuthManager(authService)
  const orgService = new OrgService(options.db, options.auth, options.permissions)
  const orgManager = new OrgManager(orgService)

  const opsService = options.opsAuth
    ? new OpsService(options.db, options.opsAuth, options.audit)
    : null

  return {
    authController: new AuthController(
      authManager,
      options.opsAuth,
      options.opsAuth ? options.audit : null,
      options.secureCookies
    ),
    orgController: new OrgController(
      authManager,
      orgManager,
      opsService,
      options.secureCookies
    ),
    opsController: opsService
      ? new OpsController(
          opsService,
          options.resolveUser,
          options.secureCookies
        )
      : null,
    healthController: new HealthController(),
  }
}

export class AuthApplication {
  constructor(private readonly deps: AuthDeps) {}

  createApp(): Hono {
    const app = new Hono()

    app.use(
      "*",
      cors({
        origin: localWebOrigins(),
        credentials: true,
      })
    )

    app.route("/", this.deps.healthController.routes())
    if (this.deps.opsController) {
      app.route("/", this.deps.opsController.routes())
    }
    app.route("/", this.deps.orgController.routes())
    app.route("/", this.deps.authController.routes())

    return app
  }
}

export function createAuthApp(options: CreateAuthAppOptions) {
  return new AuthApplication(createAuthDeps(options)).createApp()
}
