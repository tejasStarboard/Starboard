/**
 * When APP_PROFILE=starboard, fill unset provider keys with the locked stack.
 * Does not overwrite values already present in the env map.
 */
export function applyStarboardEnvDefaults(
  env: Record<string, string | undefined>
): Record<string, string | undefined> {
  const profile = env.APP_PROFILE ?? "template"
  if (profile !== "starboard") return env

  const defaults: Record<string, string> = {
    CACHE_PROVIDER: "upstash",
    RATE_LIMIT_PROVIDER: "cache",
    STORAGE_PROVIDER: "s3",
    OBSERVABILITY_PROVIDER: "sentry",
    ANALYTICS_PROVIDER: "mixpanel",
    AUDIT_PROVIDER: "drizzle",
    USAGE_PROVIDER: "drizzle",
    FEATURE_FLAGS_PROVIDER: "drizzle",
    VAULT_PROVIDER: "hashicorp",
    JOBS_PROVIDER: "dbos",
    BILLING_PROVIDER: "stripe",
    EMAIL_PROVIDER: "resend",
    SEARCH_PROVIDER: "elasticsearch",
    NOTIFICATIONS_PROVIDER: "composite",
    WEBHOOKS_PROVIDER: "http",
    AI_PROVIDER: "vercel-ai",
    AUTH_PROVIDER: "better-auth",
  }

  const out = { ...env }
  for (const [key, value] of Object.entries(defaults)) {
    if (out[key] === undefined || out[key] === "") {
      out[key] = value
    }
  }
  return out
}
