import { z } from "zod"

export const serverEnvSchema = z.object({
  NODE_ENV: z
    .enum(["development", "test", "production"])
    .default("development"),
  /**
   * When `starboard`, bootstrap prefers the locked product adapter stack
   * (see gateway Starboard profile). Template default is unset / `template`.
   */
  APP_PROFILE: z.enum(["template", "starboard"]).default("template"),
  DATABASE_URL: z.string().optional(),
  AUTH_PROVIDER: z.enum(["better-auth"]).default("better-auth"),
  AUTH_SECRET: z.string().optional(),
  AUTH_URL: z.string().url().optional(),
  /**
   * Comma-separated Better Auth emails granted platform superadmin on boot
   * (must already exist as users). Prefer this over a single shared password.
   */
  SUPERADMIN_EMAILS: z.string().optional(),
  /** @deprecated Prefer SUPERADMIN_EMAILS; still accepted as a one-element list. */
  SUPERADMIN_EMAIL: z.string().email().optional(),
  /** Optional break-glass admin cookie password for the first allowlisted email. */
  SUPERADMIN_PASSWORD: z.string().min(1).optional(),
  CACHE_PROVIDER: z.enum(["upstash", "memory"]).default("memory"),
  UPSTASH_REDIS_REST_URL: z.string().url().optional(),
  UPSTASH_REDIS_REST_TOKEN: z.string().optional(),
  STORAGE_PROVIDER: z.enum(["s3", "memory"]).default("memory"),
  S3_ENDPOINT: z.string().url().optional(),
  S3_REGION: z.string().default("auto"),
  S3_BUCKET: z.string().optional(),
  S3_ACCESS_KEY_ID: z.string().optional(),
  S3_SECRET_ACCESS_KEY: z.string().optional(),
  OBSERVABILITY_PROVIDER: z.enum(["sentry", "noop"]).default("noop"),
  SENTRY_DSN: z.string().optional(),
  ANALYTICS_PROVIDER: z.enum(["mixpanel", "noop"]).default("noop"),
  MIXPANEL_TOKEN: z.string().optional(),
  AUDIT_PROVIDER: z.enum(["drizzle", "memory"]).default("memory"),
  AI_PROVIDER: z.enum(["vercel-ai"]).default("vercel-ai"),
  AI_GATEWAY_API_KEY: z.string().optional(),
  FEATURE_FLAGS_PROVIDER: z
    .enum(["memory", "http", "drizzle"])
    .default("memory"),
  FEATURE_FLAGS_SERVICE_URL: z.string().url().optional(),
  VAULT_PROVIDER: z.enum(["memory", "hashicorp"]).default("memory"),
  VAULT_ADDR: z.string().url().optional(),
  VAULT_TOKEN: z.string().optional(),
  VAULT_MOUNT: z.string().default("secret"),
  JOBS_PROVIDER: z.enum(["memory", "dbos"]).default("memory"),
  BILLING_PROVIDER: z.enum(["memory", "stripe"]).default("memory"),
  STRIPE_SECRET_KEY: z.string().optional(),
  STRIPE_WEBHOOK_SECRET: z.string().optional(),
  EMAIL_PROVIDER: z.enum(["memory", "resend"]).default("memory"),
  RESEND_API_KEY: z.string().optional(),
  EMAIL_FROM: z.string().optional(),
  SEARCH_PROVIDER: z.enum(["memory", "elasticsearch"]).default("memory"),
  ELASTICSEARCH_URL: z.string().url().optional(),
  ELASTICSEARCH_API_KEY: z.string().optional(),
  RATE_LIMIT_PROVIDER: z.enum(["memory", "cache"]).default("memory"),
  USAGE_PROVIDER: z.enum(["memory", "drizzle"]).default("memory"),
  NOTIFICATIONS_PROVIDER: z
    .enum(["memory", "drizzle", "slack", "composite"])
    .default("memory"),
  SLACK_BOT_TOKEN: z.string().optional(),
  SLACK_DEFAULT_CHANNEL: z.string().optional(),
  WEBHOOKS_PROVIDER: z.enum(["memory", "http"]).default("memory"),
  /** JSON object: `{ "<apiKey>": "<tenantId>" }` seed for `/public/v1` (optional). */
  PUBLIC_API_KEYS: z.string().optional(),
  /** JSON object: `{ "ENV_KEY": "vault/path" }` loaded at boot when Vault is Hashicorp. */
  VAULT_DELIVER_MAP: z.string().optional(),
  GATEWAY_PORT: z.coerce.number().default(5200),
  AUTH_SERVICE_URL: z.string().url().optional(),
  DEPLOY_ADAPTER: z.enum(["cloudflare", "docker"]).default("cloudflare"),
})

export type ServerEnv = z.infer<typeof serverEnvSchema>
