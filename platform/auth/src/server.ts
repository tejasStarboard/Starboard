import { AuditModule, AuditToken } from "@workspace/audit"
import {
  AuthModule,
  AuthToken,
  AuthWithOpsPort,
  createDrizzlePermissionChecker,
} from "@workspace/auth"
import { ConfigModule, localWebOrigins } from "@workspace/config"
import * as authSchema from "@workspace/db/auth-schema"
import { createDrizzleDb } from "@workspace/db"
import { createContainer } from "@workspace/module-kit"
import { drizzleAdapter } from "better-auth/adapters/drizzle"
import { eq } from "drizzle-orm"
import { drizzle } from "drizzle-orm/postgres-js"
import postgres from "postgres"

import { createAuthApp } from "./app"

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

const baseAuth = container.resolve(AuthToken)
const audit = container.resolve(AuditToken)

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

const opsEnabled = Boolean(env.SUPERADMIN_EMAIL && env.SUPERADMIN_PASSWORD)

const auth = opsEnabled
  ? new AuthWithOpsPort(baseAuth, {
      secret: authSecret,
      email: env.SUPERADMIN_EMAIL!,
      password: env.SUPERADMIN_PASSWORD!,
      resolveUser,
    })
  : baseAuth

const opsAuth = opsEnabled ? (auth as AuthWithOpsPort) : null

const secureCookies = env.NODE_ENV === "production"

const app = createAuthApp({
  auth,
  db: appDb,
  permissions,
  audit,
  opsAuth,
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
if (opsEnabled) {
  console.info(`[auth] elevated sign-in enabled`)
}
