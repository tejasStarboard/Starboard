import { AnalyticsModule, AnalyticsToken } from "@workspace/analytics"
import { AiModule, AiToken } from "@workspace/ai"
import { AuditModule, AuditToken } from "@workspace/audit"
import { BillingModule, BillingToken } from "@workspace/billing"
import { CacheModule, CacheToken } from "@workspace/cache"
import { ConfigModule, ConfigToken, type ServerEnv } from "@workspace/config"
import { DbModule, DbToken, type Db } from "@workspace/db"
import { EmailModule, EmailToken } from "@workspace/email"
import { FeatureFlagsModule, FeatureFlagsToken } from "@workspace/feature-flags"
import { JobsModule, JobsToken } from "@workspace/jobs"
import {
  createContainer,
  type Container,
  type ModuleProvider,
} from "@workspace/module-kit"
import {
  NotificationsModule,
  NotificationsToken,
  type NotificationsModuleConfig,
} from "@workspace/notifications"
import {
  ObservabilityModule,
  ObservabilityToken,
} from "@workspace/observability"
import { RateLimitModule, RateLimitToken } from "@workspace/rate-limit"
import {
  SearchModule,
  SearchToken,
  type SearchModuleConfig,
} from "@workspace/search"
import { StorageModule, StorageToken } from "@workspace/storage"
import { UsageModule, UsageToken } from "@workspace/usage"
import { VaultModule, VaultToken, loadSecretsFromVault } from "@workspace/vault"
import { WebhooksModule, WebhooksToken } from "@workspace/webhooks"
import postgres from "postgres"

export type GatewayModules = {
  env: ServerEnv
  container: Container
}

/**
 * Composition root — the only place that knows concrete providers.
 * Downstream code depends on ports resolved from the container (DIP).
 *
 * `APP_PROFILE=starboard` (via config defaults) selects the locked product stack.
 */
export class GatewayBootstrap {
  constructor(
    private readonly source: Record<string, string | undefined> = process.env
  ) {}

  boot(): GatewayModules {
    const container = createContainer()
    const env = new ConfigModule(this.source).create()
    container.bind(ConfigToken, env)

    const db = this.registerDb(container, env)

    const modules: ModuleProvider[] = [
      new CacheModule(
        env.CACHE_PROVIDER === "upstash" &&
          env.UPSTASH_REDIS_REST_URL &&
          env.UPSTASH_REDIS_REST_TOKEN
          ? {
              provider: "upstash",
              url: env.UPSTASH_REDIS_REST_URL,
              token: env.UPSTASH_REDIS_REST_TOKEN,
            }
          : { provider: "memory" }
      ),
      new ObservabilityModule(
        env.OBSERVABILITY_PROVIDER === "sentry" && env.SENTRY_DSN
          ? {
              provider: "sentry",
              dsn: env.SENTRY_DSN,
              environment: env.NODE_ENV,
            }
          : { provider: "noop" }
      ),
      new AnalyticsModule(
        env.ANALYTICS_PROVIDER === "mixpanel" && env.MIXPANEL_TOKEN
          ? { provider: "mixpanel", token: env.MIXPANEL_TOKEN }
          : { provider: "noop" }
      ),
      new AuditModule(this.createAuditConfig(env, db)),
      new AiModule({ provider: env.AI_PROVIDER }),
      new FeatureFlagsModule(this.createFeatureFlagsConfig(env, db)),
      new VaultModule(this.createVaultConfig(env)),
      new JobsModule(
        env.JOBS_PROVIDER === "dbos"
          ? { provider: "dbos", databaseUrl: env.DATABASE_URL }
          : { provider: "memory" }
      ),
      new BillingModule(this.createBillingConfig(env, db)),
      new EmailModule(this.createEmailConfig(env)),
      new SearchModule(this.createSearchConfig(env)),
      new UsageModule(this.createUsageConfig(env, db)),
      new WebhooksModule(
        env.WEBHOOKS_PROVIDER === "http"
          ? { provider: "http" }
          : { provider: "memory" }
      ),
      this.createStorageModule(env),
    ]

    for (const module of modules) {
      module.register(container)
    }

    new RateLimitModule(this.createRateLimitConfig(env, container)).register(
      container
    )
    new NotificationsModule(
      this.createNotificationsConfig(env, db, container)
    ).register(container)

    container.resolve(CacheToken)
    container.resolve(ObservabilityToken)
    container.resolve(AnalyticsToken)
    container.resolve(AuditToken)
    container.resolve(AiToken)
    container.resolve(FeatureFlagsToken)
    container.resolve(VaultToken)
    container.resolve(JobsToken)
    container.resolve(BillingToken)
    container.resolve(EmailToken)
    container.resolve(SearchToken)
    container.resolve(UsageToken)
    container.resolve(WebhooksToken)
    container.resolve(StorageToken)
    container.resolve(RateLimitToken)
    container.resolve(NotificationsToken)

    void loadSecretsFromVault(
      container.resolve(VaultToken),
      env.VAULT_DELIVER_MAP
    )

    return { env, container }
  }

  private registerDb(container: Container, env: ServerEnv): Db | undefined {
    if (!env.DATABASE_URL) {
      return undefined
    }

    const client = postgres(env.DATABASE_URL)
    new DbModule({ client }).register(container)
    return container.resolve(DbToken)
  }

  private createFeatureFlagsConfig(env: ServerEnv, db: Db | undefined) {
    if (env.FEATURE_FLAGS_PROVIDER === "drizzle") {
      if (!db) {
        throw new Error("FEATURE_FLAGS_PROVIDER=drizzle requires DATABASE_URL")
      }
      return { provider: "drizzle" as const, db }
    }
    if (env.FEATURE_FLAGS_PROVIDER === "http") {
      return {
        provider: "http" as const,
        baseUrl: env.FEATURE_FLAGS_SERVICE_URL ?? "http://localhost:5202",
      }
    }
    return { provider: "memory" as const }
  }

  private createSearchConfig(env: ServerEnv): SearchModuleConfig {
    if (env.SEARCH_PROVIDER === "elasticsearch") {
      if (!env.ELASTICSEARCH_URL) {
        throw new Error(
          "SEARCH_PROVIDER=elasticsearch requires ELASTICSEARCH_URL"
        )
      }
      return {
        provider: "elasticsearch",
        url: env.ELASTICSEARCH_URL,
        apiKey: env.ELASTICSEARCH_API_KEY,
      }
    }
    return { provider: "memory" }
  }

  private createNotificationsConfig(
    env: ServerEnv,
    db: Db | undefined,
    container: Container
  ): NotificationsModuleConfig {
    const email = container.resolve(EmailToken)
    if (env.NOTIFICATIONS_PROVIDER === "composite") {
      if (!env.SLACK_BOT_TOKEN) {
        throw new Error(
          "NOTIFICATIONS_PROVIDER=composite requires SLACK_BOT_TOKEN"
        )
      }
      return {
        provider: "composite",
        db,
        email,
        slack: {
          botToken: env.SLACK_BOT_TOKEN,
          defaultChannel: env.SLACK_DEFAULT_CHANNEL,
        },
      }
    }
    if (env.NOTIFICATIONS_PROVIDER === "drizzle") {
      if (!db) {
        throw new Error("NOTIFICATIONS_PROVIDER=drizzle requires DATABASE_URL")
      }
      return { provider: "drizzle", db, email }
    }
    if (env.NOTIFICATIONS_PROVIDER === "slack") {
      if (!env.SLACK_BOT_TOKEN) {
        throw new Error("NOTIFICATIONS_PROVIDER=slack requires SLACK_BOT_TOKEN")
      }
      return {
        provider: "slack",
        botToken: env.SLACK_BOT_TOKEN,
        defaultChannel: env.SLACK_DEFAULT_CHANNEL,
      }
    }
    return { provider: "memory", email }
  }

  private createAuditConfig(env: ServerEnv, db: Db | undefined) {
    if (env.AUDIT_PROVIDER !== "drizzle") {
      return { provider: "memory" as const }
    }
    if (!db) {
      throw new Error(
        "AUDIT_PROVIDER=drizzle requires DATABASE_URL (Drizzle adapter)"
      )
    }
    return { provider: "drizzle" as const, db }
  }

  private createVaultConfig(env: ServerEnv) {
    if (env.VAULT_PROVIDER !== "hashicorp") {
      return { provider: "memory" as const }
    }
    if (!env.VAULT_ADDR || !env.VAULT_TOKEN) {
      throw new Error(
        "VAULT_PROVIDER=hashicorp requires VAULT_ADDR and VAULT_TOKEN"
      )
    }
    return {
      provider: "hashicorp" as const,
      address: env.VAULT_ADDR,
      token: env.VAULT_TOKEN,
      mount: env.VAULT_MOUNT,
    }
  }

  private createBillingConfig(env: ServerEnv, db: Db | undefined) {
    if (env.BILLING_PROVIDER !== "stripe") {
      return { provider: "memory" as const }
    }
    if (!env.STRIPE_SECRET_KEY) {
      throw new Error("BILLING_PROVIDER=stripe requires STRIPE_SECRET_KEY")
    }
    return {
      provider: "stripe" as const,
      secretKey: env.STRIPE_SECRET_KEY,
      webhookSecret: env.STRIPE_WEBHOOK_SECRET,
      db,
    }
  }

  private createUsageConfig(env: ServerEnv, db: Db | undefined) {
    if (env.USAGE_PROVIDER === "drizzle") {
      if (!db) {
        throw new Error("USAGE_PROVIDER=drizzle requires DATABASE_URL")
      }
      return { provider: "drizzle" as const, db }
    }
    return { provider: "memory" as const }
  }

  private createEmailConfig(env: ServerEnv) {
    if (env.EMAIL_PROVIDER !== "resend") {
      return { provider: "memory" as const }
    }
    if (!env.RESEND_API_KEY) {
      throw new Error("EMAIL_PROVIDER=resend requires RESEND_API_KEY")
    }
    return {
      provider: "resend" as const,
      apiKey: env.RESEND_API_KEY,
      from: env.EMAIL_FROM ?? "noreply@example.com",
    }
  }

  private createRateLimitConfig(env: ServerEnv, container: Container) {
    if (env.RATE_LIMIT_PROVIDER === "cache") {
      return {
        provider: "cache" as const,
        cache: container.resolve(CacheToken),
      }
    }
    return { provider: "memory" as const }
  }

  private createStorageModule(env: ServerEnv): StorageModule {
    if (env.STORAGE_PROVIDER === "s3") {
      const { S3_BUCKET, S3_ACCESS_KEY_ID, S3_SECRET_ACCESS_KEY } = env
      if (!S3_BUCKET || !S3_ACCESS_KEY_ID || !S3_SECRET_ACCESS_KEY) {
        throw new Error(
          "STORAGE_PROVIDER=s3 requires S3_BUCKET, S3_ACCESS_KEY_ID, and S3_SECRET_ACCESS_KEY"
        )
      }
      return new StorageModule({
        provider: "s3",
        endpoint: env.S3_ENDPOINT,
        region: env.S3_REGION,
        bucket: S3_BUCKET,
        accessKeyId: S3_ACCESS_KEY_ID,
        secretAccessKey: S3_SECRET_ACCESS_KEY,
      })
    }
    return new StorageModule({ provider: "memory" })
  }
}

export function bootstrapGateway(
  source: Record<string, string | undefined> = process.env
): GatewayModules {
  return new GatewayBootstrap(source).boot()
}
