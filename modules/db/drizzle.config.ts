import { existsSync, readFileSync } from "node:fs"
import { dirname, resolve } from "node:path"
import { fileURLToPath } from "node:url"

import { defineConfig } from "drizzle-kit"

// drizzle-kit may evaluate this file as CJS where `import.meta.dirname` is
// missing; fall back to `import.meta.url` or cwd (package scripts run here).
const configDir =
  import.meta.dirname ??
  (typeof import.meta.url === "string"
    ? dirname(fileURLToPath(import.meta.url))
    : process.cwd())

// Load monorepo root `.env` when DATABASE_URL is not already set (drizzle-kit
// does not load dotenv by itself).
const rootEnv = resolve(configDir, "../../.env")
if (!process.env.DATABASE_URL && existsSync(rootEnv)) {
  for (const line of readFileSync(rootEnv, "utf8").split("\n")) {
    const trimmed = line.trim()
    if (!trimmed || trimmed.startsWith("#")) continue
    const eq = trimmed.indexOf("=")
    if (eq <= 0) continue
    const key = trimmed.slice(0, eq).trim()
    let value = trimmed.slice(eq + 1).trim()
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1)
    }
    if (!(key in process.env)) process.env[key] = value
  }
}

const databaseUrl =
  process.env.DATABASE_URL ??
  "postgres://starboard:starboard@localhost:5432/starboard"

/**
 * Domain schemas live under `src/schema/` (auth, api, quotes, …).
 * Generate a named migration phase:
 *   pnpm --filter @workspace/db exec drizzle-kit generate --name auth
 *   pnpm --filter @workspace/db exec drizzle-kit generate --name api
 * Custom SQL (seeds):
 *   pnpm --filter @workspace/db exec drizzle-kit generate --custom --name <seed>
 */
export default defineConfig({
  dialect: "postgresql",
  schema: [
    "./src/schema/auth.ts",
    "./src/schema/audit.ts",
    "./src/schema/api.ts",
    "./src/schema/usage.ts",
    "./src/schema/billing.ts",
    "./src/schema/webhooks.ts",
    "./src/schema/flags.ts",
    "./src/schema/notifications.ts",
    "./src/schema/admin.ts",
    "./src/schema/email-sync.ts",
    "./src/schema/credentials.ts",
    "./src/schema/quotes-details.ts",
    "./src/schema/packs-schema.ts",
    "./src/schema/packs.ts",
    "./src/schema/quotes-schema.ts",
    "./src/schema/quotes.ts",
    "./src/schema/geodata.ts",
    "./src/schema/documents.ts",
    "./src/schema/bookings-schema.ts",
    "./src/schema/bookings.ts",
    "./src/schema/catalog-schema.ts",
    "./src/schema/catalog.ts",
    "./src/schema/crm-schema.ts",
    "./src/schema/crm.ts",
  ],
  out: "./drizzle",
  dbCredentials: {
    url: databaseUrl,
  },
  schemaFilter: [
    "auth",
    "audit",
    "api",
    "usage",
    "billing",
    "webhooks",
    "flags",
    "notifications",
    "admin",
    "email_sync",
    "credentials",
    "packs",
    "quotes",
    "geodata",
    "documents",
    "bookings",
    "catalog",
    "crm",
  ],
  breakpoints: true,
})
