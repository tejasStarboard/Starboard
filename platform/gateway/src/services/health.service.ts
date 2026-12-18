import type { ServerEnv } from "@workspace/config"

export type GatewayHealth = {
  ok: true
  service: "gateway"
  profile: ServerEnv["APP_PROFILE"]
  providers: {
    cache: ServerEnv["CACHE_PROVIDER"]
    observability: ServerEnv["OBSERVABILITY_PROVIDER"]
    analytics: ServerEnv["ANALYTICS_PROVIDER"]
    audit: ServerEnv["AUDIT_PROVIDER"]
    storage: ServerEnv["STORAGE_PROVIDER"]
    ai: ServerEnv["AI_PROVIDER"]
    featureFlags: ServerEnv["FEATURE_FLAGS_PROVIDER"]
    jobs: ServerEnv["JOBS_PROVIDER"]
    billing: ServerEnv["BILLING_PROVIDER"]
    email: ServerEnv["EMAIL_PROVIDER"]
    search: ServerEnv["SEARCH_PROVIDER"]
    rateLimit: ServerEnv["RATE_LIMIT_PROVIDER"]
    usage: ServerEnv["USAGE_PROVIDER"]
    notifications: ServerEnv["NOTIFICATIONS_PROVIDER"]
    webhooks: ServerEnv["WEBHOOKS_PROVIDER"]
    vault: ServerEnv["VAULT_PROVIDER"]
  }
}

export class HealthService {
  constructor(private readonly env: ServerEnv) {}

  getHealth(): GatewayHealth {
    return {
      ok: true,
      service: "gateway",
      profile: this.env.APP_PROFILE,
      providers: {
        cache: this.env.CACHE_PROVIDER,
        observability: this.env.OBSERVABILITY_PROVIDER,
        analytics: this.env.ANALYTICS_PROVIDER,
        audit: this.env.AUDIT_PROVIDER,
        storage: this.env.STORAGE_PROVIDER,
        ai: this.env.AI_PROVIDER,
        featureFlags: this.env.FEATURE_FLAGS_PROVIDER,
        jobs: this.env.JOBS_PROVIDER,
        billing: this.env.BILLING_PROVIDER,
        email: this.env.EMAIL_PROVIDER,
        search: this.env.SEARCH_PROVIDER,
        rateLimit: this.env.RATE_LIMIT_PROVIDER,
        usage: this.env.USAGE_PROVIDER,
        notifications: this.env.NOTIFICATIONS_PROVIDER,
        webhooks: this.env.WEBHOOKS_PROVIDER,
        vault: this.env.VAULT_PROVIDER,
      },
    }
  }
}
