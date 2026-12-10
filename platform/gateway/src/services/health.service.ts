import type { ServerEnv } from "@workspace/config"

export type GatewayHealth = {
  ok: true
  service: "gateway"
  providers: {
    cache: ServerEnv["CACHE_PROVIDER"]
    observability: ServerEnv["OBSERVABILITY_PROVIDER"]
    analytics: ServerEnv["ANALYTICS_PROVIDER"]
    audit: ServerEnv["AUDIT_PROVIDER"]
    storage: ServerEnv["STORAGE_PROVIDER"]
    ai: ServerEnv["AI_PROVIDER"]
    featureFlags: ServerEnv["FEATURE_FLAGS_PROVIDER"]
  }
}

export class HealthService {
  constructor(private readonly env: ServerEnv) {}

  getHealth(): GatewayHealth {
    return {
      ok: true,
      service: "gateway",
      providers: {
        cache: this.env.CACHE_PROVIDER,
        observability: this.env.OBSERVABILITY_PROVIDER,
        analytics: this.env.ANALYTICS_PROVIDER,
        audit: this.env.AUDIT_PROVIDER,
        storage: this.env.STORAGE_PROVIDER,
        ai: this.env.AI_PROVIDER,
        featureFlags: this.env.FEATURE_FLAGS_PROVIDER,
      },
    }
  }
}
