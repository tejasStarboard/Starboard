import type { AuditPort } from "@workspace/audit"
import type { PermissionChecker } from "@workspace/auth"
import { AuthWithSuperadminPort } from "@workspace/auth"
import type { BillingPort } from "@workspace/billing"
import { localWebOrigins } from "@workspace/config"
import type { Db } from "@workspace/db"
import type { EmailPort } from "@workspace/email"
import { Hono } from "hono"
import { cors } from "hono/cors"

import { AdminController } from "./controllers/admin.controller"
import { AuthController } from "./controllers/auth.controller"
import { HealthController } from "./controllers/health.controller"
import { OrgController } from "./controllers/org.controller"
import { AuthManager } from "./managers/auth.manager"
import { OrgManager } from "./managers/org.manager"
import { AdminService } from "./services/admin.service"
import { AuthService } from "./services/auth.service"
import { InviteService } from "./services/invite.service"
import { OrgService } from "./services/org.service"

export type AuthDeps = {
  authController: AuthController
  orgController: OrgController
  adminController: AdminController | null
  healthController: HealthController
}

export type CreateAuthAppOptions = {
  auth: AuthWithSuperadminPort | import("@workspace/auth").AuthPort
  db: Db
  permissions: PermissionChecker
  audit: AuditPort
  email: EmailPort
  billing: BillingPort
  adminAuth: AuthWithSuperadminPort | null
  resolveUser: (
    userId: string
  ) => Promise<{ id: string; email: string; name?: string | null } | null>
  secureCookies: boolean
}

export function createAuthDeps(options: CreateAuthAppOptions): AuthDeps {
  const orgService = new OrgService(
    options.db,
    options.auth,
    options.permissions
  )
  const authService = new AuthService(options.auth, (headers, session) =>
    orgService.bindTenantMembership(headers, session)
  )
  const authManager = new AuthManager(authService)
  const orgManager = new OrgManager(orgService)
  const inviteService = new InviteService(
    options.db,
    options.permissions,
    options.email,
    options.billing
  )

  const adminService = options.adminAuth
    ? new AdminService(
        options.db,
        options.auth,
        options.adminAuth,
        options.audit
      )
    : null

  return {
    authController: new AuthController(
      authManager,
      options.adminAuth,
      options.adminAuth ? options.audit : null,
      options.secureCookies
    ),
    orgController: new OrgController(
      authManager,
      orgManager,
      inviteService,
      adminService,
      options.secureCookies
    ),
    adminController: adminService
      ? new AdminController(
          adminService,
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
    if (this.deps.adminController) {
      app.route("/", this.deps.adminController.routes())
    }
    app.route("/", this.deps.orgController.routes())
    app.route("/", this.deps.authController.routes())

    return app
  }
}

export function createAuthApp(options: CreateAuthAppOptions) {
  return new AuthApplication(createAuthDeps(options)).createApp()
}
