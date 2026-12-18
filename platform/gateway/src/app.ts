import { AuditToken } from "@workspace/audit"
import { BillingToken } from "@workspace/billing"
import { localWebOrigins } from "@workspace/config"
import { DbToken, type Db } from "@workspace/db"
import { ObservabilityToken } from "@workspace/observability"
import { RateLimitToken, type RateLimitPort } from "@workspace/rate-limit"
import { UsageToken } from "@workspace/usage"
import { VaultToken } from "@workspace/vault"
import { WebhooksToken } from "@workspace/webhooks"
import { Hono } from "hono"
import { cors } from "hono/cors"
import { logger } from "hono/logger"

import type { GatewayModules } from "./bootstrap"
import { AdminApiKeysController } from "./controllers/admin-api-keys.controller"
import { AdminAuditController } from "./controllers/admin-audit.controller"
import { AdminBillingController } from "./controllers/admin-billing.controller"
import { AdminHealthController } from "./controllers/admin-health.controller"
import { AdminMessagingController } from "./controllers/admin-messaging.controller"
import { AdminVaultController } from "./controllers/admin-vault.controller"
import { AdminWebhooksController } from "./controllers/admin-webhooks.controller"
import { AiController } from "./controllers/ai.controller"
import { HealthController } from "./controllers/health.controller"
import { ProxyController } from "./controllers/proxy.controller"
import { PublicApiController } from "./controllers/public-api.controller"
import { WebhooksController } from "./controllers/webhooks.controller"
import { isAppError } from "./errors"
import { ApiKeyStore } from "./lib/api-keys"
import { AiManager } from "./managers/ai.manager"
import { HealthManager } from "./managers/health.manager"
import { ProxyManager } from "./managers/proxy.manager"
import { SessionManager } from "./managers/session.manager"
import { AiService } from "./services/ai.service"
import { HealthService } from "./services/health.service"
import { ProxyService } from "./services/proxy.service"
import { SessionService } from "./services/session.service"
import type { GatewayHonoEnv } from "./types"

function parsePublicApiKeys(raw: string | undefined): Record<string, string> {
  if (!raw?.trim()) return {}
  try {
    const parsed = JSON.parse(raw) as unknown
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return {}
    }
    const out: Record<string, string> = {}
    for (const [k, v] of Object.entries(parsed)) {
      if (typeof v === "string") out[k] = v
    }
    return out
  } catch {
    return {}
  }
}

export type GatewayDeps = {
  healthController: HealthController
  aiController: AiController
  proxyController: ProxyController
  webhooksController: WebhooksController
  publicApiController: PublicApiController
  adminApiKeysController: AdminApiKeysController | null
  adminWebhooksController: AdminWebhooksController
  adminAuditController: AdminAuditController
  adminBillingController: AdminBillingController
  adminVaultController: AdminVaultController
  adminHealthController: AdminHealthController
  adminMessagingController: AdminMessagingController | null
  rateLimit: RateLimitPort
}

export function createGatewayDeps(modules: GatewayModules): GatewayDeps {
  const { env, container } = modules
  const audit = container.resolve(AuditToken)
  const billing = container.resolve(BillingToken)
  const rateLimit = container.resolve(RateLimitToken)
  const usage = container.resolve(UsageToken)
  const outboundWebhooks = container.resolve(WebhooksToken)
  const vault = container.resolve(VaultToken)

  const healthService = new HealthService(env)
  const aiService = new AiService(env, audit)
  const proxyService = new ProxyService()
  const sessionService = new SessionService(
    env.AUTH_SERVICE_URL ?? "http://localhost:5201"
  )

  const healthManager = new HealthManager(healthService)
  const aiManager = new AiManager(aiService)
  const proxyManager = new ProxyManager(proxyService)
  const sessionManager = new SessionManager(sessionService)

  let db: Db | null = null
  let keyStore: ApiKeyStore | null = null
  try {
    db = container.resolve(DbToken)
    keyStore = new ApiKeyStore(db)
  } catch {
    db = null
    keyStore = null
  }

  return {
    healthController: new HealthController(healthManager),
    aiController: new AiController(aiManager),
    proxyController: new ProxyController(proxyManager, sessionManager, env),
    webhooksController: new WebhooksController(billing),
    publicApiController: new PublicApiController(
      parsePublicApiKeys(env.PUBLIC_API_KEYS),
      rateLimit,
      usage,
      keyStore
    ),
    adminApiKeysController: keyStore
      ? new AdminApiKeysController(keyStore, sessionManager)
      : null,
    adminWebhooksController: new AdminWebhooksController(
      outboundWebhooks,
      sessionManager,
      db
    ),
    adminAuditController: new AdminAuditController(audit, sessionManager),
    adminBillingController: new AdminBillingController(billing, sessionManager),
    adminVaultController: new AdminVaultController(
      vault,
      sessionManager,
      audit
    ),
    adminHealthController: new AdminHealthController(
      healthService,
      sessionManager,
      env
    ),
    adminMessagingController: db
      ? new AdminMessagingController(db, sessionManager)
      : null,
    rateLimit,
  }
}

export class GatewayApplication {
  constructor(
    private readonly modules: GatewayModules,
    private readonly deps: GatewayDeps = createGatewayDeps(modules)
  ) {}

  createApp(): Hono<GatewayHonoEnv> {
    const app = new Hono<GatewayHonoEnv>()
    const observability = this.modules.container.resolve(ObservabilityToken)

    app.use("*", logger())
    app.use(
      "*",
      cors({
        origin: localWebOrigins(),
        credentials: true,
      })
    )

    app.use("*", async (c, next) => {
      const requestId = crypto.randomUUID()
      c.set("requestId", requestId)
      c.header("x-request-id", requestId)
      await next()
    })

    app.route("/", this.deps.healthController.routes())
    app.route("/webhooks", this.deps.webhooksController.routes())
    app.route("/public/v1", this.deps.publicApiController.routes())
    // Platform admin APIs live under /api/v1/admin/* so they never collide with
    // the control-panel SPA routes at /admin/*.
    if (this.deps.adminApiKeysController) {
      app.route(
        "/api/v1/admin/api-keys",
        this.deps.adminApiKeysController.routes()
      )
    }
    app.route(
      "/api/v1/admin/webhooks",
      this.deps.adminWebhooksController.routes()
    )
    app.route("/api/v1/admin/audit", this.deps.adminAuditController.routes())
    app.route(
      "/api/v1/admin/billing",
      this.deps.adminBillingController.routes()
    )
    app.route("/api/v1/admin/vault", this.deps.adminVaultController.routes())
    app.route("/api/v1/admin/health", this.deps.adminHealthController.routes())
    if (this.deps.adminMessagingController) {
      app.route(
        "/api/v1/admin/messaging",
        this.deps.adminMessagingController.routes()
      )
    }

    app.use("/ai/*", async (c, next) => {
      const ip =
        c.req.header("x-forwarded-for")?.split(",")[0]?.trim() ||
        c.req.header("cf-connecting-ip") ||
        "local"
      const result = await this.deps.rateLimit.check({
        key: `ai:${ip}`,
        limit: 30,
        windowSec: 60,
      })
      c.header("x-ratelimit-remaining", String(result.remaining))
      if (!result.allowed) {
        return c.json(
          {
            error: "rate_limited",
            message: "Rate limit exceeded",
            requestId: c.get("requestId"),
          },
          429
        )
      }
      await next()
    })

    app.route("/ai", this.deps.aiController.routes())
    app.route("/", this.deps.proxyController.routes())

    app.onError((err, c) => {
      const requestId = c.get("requestId")
      if (isAppError(err)) {
        return c.json(
          {
            error: err.code,
            message: err.publicMessage,
            requestId,
          },
          err.status as 400
        )
      }
      observability.captureException(err, {
        path: c.req.path,
        requestId,
      })
      return c.json({ error: "internal_error", requestId }, 500)
    })

    return app
  }
}

export function createGatewayApp(modules: GatewayModules) {
  return new GatewayApplication(modules).createApp()
}
