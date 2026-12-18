import { AuditModule, AuditToken } from "@workspace/audit"
import {
  AuthModule,
  AuthToken,
  AuthWithSuperadminPort,
  createDrizzlePermissionChecker,
} from "@workspace/auth"
import { BillingModule, BillingToken } from "@workspace/billing"
import {
  ConfigModule,
  localWebOrigins,
  resolveSuperadminEmails,
} from "@workspace/config"
import * as authSchema from "@workspace/db/auth-schema"
import { createDrizzleDb } from "@workspace/db"
import { EmailModule, EmailToken } from "@workspace/email"
import { createContainer } from "@workspace/module-kit"
import { drizzleAdapter } from "better-auth/adapters/drizzle"
import { eq } from "drizzle-orm"
import { drizzle } from "drizzle-orm/postgres-js"
import postgres from "postgres"

import { createAuthApp } from "./app"
import { syncSuperadminAllowlist } from "./lib/sync-superadmins"

const port = 5201
const container = createContainer()
const env = new ConfigModule().create()

if (!env.DATABASE_URL) {
  throw new Error(
    "DATABASE_URL is required to wire Better Auth to Postgres (Drizzle adapter)"
  )
}

/** Public URL the browser uses (via gateway `/auth` or shell Vite proxy). */
const publicAuthUrl = env.AUTH_URL ?? "http://localhost:5200/auth"
const authSecret = env.AUTH_SECRET ?? "dev-only-change-me-please-32chars!!"

const sql = postgres(env.DATABASE_URL)
const authDb = drizzle(sql, { schema: authSchema })
const appDb = createDrizzleDb(sql)
const permissions = createDrizzlePermissionChecker(appDb)

new AuthModule({
  provider: "better-auth",
  secret: authSecret,
  baseURL: publicAuthUrl,
  trustedOrigins: localWebOrigins(),
  database: drizzleAdapter(authDb, {
    provider: "pg",
    schema: authSchema,
  }),
}).register(container)

new AuditModule({ provider: "drizzle", db: appDb }).register(container)

new EmailModule(
  env.EMAIL_PROVIDER === "resend" && env.RESEND_API_KEY
    ? {
        provider: "resend",
        apiKey: env.RESEND_API_KEY,
        from: env.EMAIL_FROM ?? "noreply@example.com",
      }
    : { provider: "memory" }
).register(container)

new BillingModule(
  env.BILLING_PROVIDER === "stripe" && env.STRIPE_SECRET_KEY
    ? {
        provider: "stripe",
        secretKey: env.STRIPE_SECRET_KEY,
        webhookSecret: env.STRIPE_WEBHOOK_SECRET,
      }
    : { provider: "memory" }
).register(container)

const baseAuth = container.resolve(AuthToken)
const audit = container.resolve(AuditToken)
const email = container.resolve(EmailToken)
const billing = container.resolve(BillingToken)

async function resolveUser(userId: string) {
  const [row] = await authDb
    .select({
      id: authSchema.user.id,
      email: authSchema.user.email,
      name: authSchema.user.name,
    })
    .from(authSchema.user)
    .where(eq(authSchema.user.id, userId))
    .limit(1)
  return row ?? null
}

const superadminEmails = resolveSuperadminEmails(env)
const breakGlassPassword = env.SUPERADMIN_PASSWORD
const adminEmail = superadminEmails[0] ?? "admin@localhost"

// Always wrap so BA superadmins can mint/update the admin cookie for impersonation.
const auth = new AuthWithSuperadminPort(baseAuth, {
  secret: authSecret,
  email: adminEmail,
  password: breakGlassPassword,
  resolveUser,
})
const adminAuth = auth

const secureCookies = env.NODE_ENV === "production"

const syncResult = await syncSuperadminAllowlist(authDb, superadminEmails)

const app = createAuthApp({
  auth,
  db: appDb,
  permissions,
  audit,
  email,
  billing,
  adminAuth,
  resolveUser,
  secureCookies,
})

export default {
  port,
  fetch: app.fetch,
}

console.info(`[auth] listening on http://localhost:${port}`)
console.info(`[auth] public baseURL ${publicAuthUrl}`)
console.info(`[auth] database drizzle/postgres`)
if (breakGlassPassword) {
  console.info(`[auth] elevated break-glass sign-in enabled for ${adminEmail}`)
}
if (superadminEmails.length > 0) {
  console.info(
    `[auth] superadmin allowlist synced: granted=${syncResult.granted.length} missing=${syncResult.missing.length}`
  )
  if (syncResult.missing.length > 0) {
    console.warn(
      `[auth] SUPERADMIN_EMAILS not found in auth.user (sign up first): ${syncResult.missing.join(", ")}`
    )
  }
}
