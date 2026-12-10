import { z } from "zod"

export const serverEnvSchema = z.object({
  NODE_ENV: z
    .enum(["development", "test", "production"])
    .default("development"),
  DATABASE_URL: z.string().optional(),
  AUTH_PROVIDER: z.enum(["better-auth"]).default("better-auth"),
  AUTH_SECRET: z.string().optional(),
  AUTH_URL: z.string().url().optional(),
  /** Server-only elevated login (never expose to Vite / client). */
  SUPERADMIN_EMAIL: z.string().email().optional(),
  SUPERADMIN_PASSWORD: z.string().min(1).optional(),
  CACHE_PROVIDER: z.enum(["upstash", "memory"]).default("memory"),
  UPSTASH_REDIS_REST_URL: z.string().url().optional(),
  UPSTASH_REDIS_REST_TOKEN: z.string().optional(),
  STORAGE_PROVIDER: z.enum(["s3"]).default("s3"),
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
  FEATURE_FLAGS_PROVIDER: z.enum(["memory", "http"]).default("memory"),
  FEATURE_FLAGS_SERVICE_URL: z.string().url().optional(),
  VAULT_PROVIDER: z.enum(["memory", "hashicorp"]).default("memory"),
  VAULT_ADDR: z.string().url().optional(),
  VAULT_TOKEN: z.string().optional(),
  VAULT_MOUNT: z.string().default("secret"),
  GATEWAY_PORT: z.coerce.number().default(5200),
  AUTH_SERVICE_URL: z.string().url().optional(),
  DEPLOY_ADAPTER: z.enum(["cloudflare", "docker"]).default("cloudflare"),
})

export type ServerEnv = z.infer<typeof serverEnvSchema>
