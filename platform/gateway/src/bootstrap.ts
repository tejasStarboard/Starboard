import { AnalyticsModule, AnalyticsToken } from "@workspace/analytics"
import { AiModule, AiToken } from "@workspace/ai"
import { AuditModule, AuditToken } from "@workspace/audit"
import { CacheModule, CacheToken } from "@workspace/cache"
import { ConfigModule, ConfigToken, type ServerEnv } from "@workspace/config"
import { DbModule, DbToken, type Db } from "@workspace/db"
import { FeatureFlagsModule, FeatureFlagsToken } from "@workspace/feature-flags"
import {
  createContainer,
  type Container,
  type ModuleProvider,
} from "@workspace/module-kit"
import {
  ObservabilityModule,
  ObservabilityToken,
} from "@workspace/observability"
import { StorageModule, StorageToken } from "@workspace/storage"
import { VaultModule, VaultToken } from "@workspace/vault"
import postgres from "postgres"

export type GatewayModules = {
  env: ServerEnv
  container: Container
}

/**
 * Composition root — the only place that knows concrete providers.
 * Downstream code depends on ports resolved from the container (DIP).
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
      new FeatureFlagsModule(
        env.FEATURE_FLAGS_PROVIDER === "http"
          ? {
              provider: "http",
              baseUrl: env.FEATURE_FLAGS_SERVICE_URL ?? "http://localhost:5202",
            }
          : { provider: "memory" }
      ),
      new VaultModule(this.createVaultConfig(env)),
    ]

    const storage = this.createStorageModule(env)
    if (storage) {
      modules.push(storage)
    }

    for (const module of modules) {
      module.register(container)
    }

    // Eager resolve so misconfiguration fails at boot, not on first request.
    container.resolve(CacheToken)
    container.resolve(ObservabilityToken)
    container.resolve(AnalyticsToken)
    container.resolve(AuditToken)
    container.resolve(AiToken)
    container.resolve(FeatureFlagsToken)
    container.resolve(VaultToken)
    if (storage) {
      container.resolve(StorageToken)
    }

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

  private createStorageModule(env: ServerEnv): StorageModule | undefined {
    if (env.STORAGE_PROVIDER !== "s3") {
      return undefined
    }

    const { S3_BUCKET, S3_ACCESS_KEY_ID, S3_SECRET_ACCESS_KEY } = env
    if (!S3_BUCKET || !S3_ACCESS_KEY_ID || !S3_SECRET_ACCESS_KEY) {
      if (env.S3_ENDPOINT || S3_BUCKET || S3_ACCESS_KEY_ID) {
        throw new Error(
          "STORAGE_PROVIDER=s3 requires S3_BUCKET, S3_ACCESS_KEY_ID, and S3_SECRET_ACCESS_KEY"
        )
      }
      return undefined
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
}

export function bootstrapGateway(
  source: Record<string, string | undefined> = process.env
): GatewayModules {
  return new GatewayBootstrap(source).boot()
}
