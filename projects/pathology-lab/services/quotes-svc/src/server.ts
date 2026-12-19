import { createDrizzlePermissionChecker } from "@workspace/auth"
import { createDrizzleDb } from "@workspace/db"
import postgres from "postgres"

import { createQuotesSvcApp } from "./app"

const port = Number(process.env.PORT ?? 5320)

const databaseUrl = process.env.DATABASE_URL
if (!databaseUrl) {
  throw new Error("DATABASE_URL is required for pathology quotes-svc")
}

const sql = postgres(databaseUrl)
const db = createDrizzleDb(sql)
const permissions = createDrizzlePermissionChecker(db)
const app = createQuotesSvcApp({ permissions, db })

export default {
  port,
  fetch: app.fetch,
}

console.info(`[pathology-quotes-svc] listening on http://localhost:${port}`)
