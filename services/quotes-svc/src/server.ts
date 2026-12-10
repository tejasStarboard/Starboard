import { createDrizzlePermissionChecker } from "@workspace/auth"
import { createDrizzleDb } from "@workspace/db"
import postgres from "postgres"

import { createQuotesSvcApp } from "./app"

const port = Number(process.env.PORT ?? 5300)

const databaseUrl = process.env.DATABASE_URL
if (!databaseUrl) {
  throw new Error("DATABASE_URL is required for quotes-svc permission checks")
}

const sql = postgres(databaseUrl)
const db = createDrizzleDb(sql)
const permissions = createDrizzlePermissionChecker(db)
const app = createQuotesSvcApp({ permissions })

export default {
  port,
  fetch: app.fetch,
}

console.info(`[quotes-svc] listening on http://localhost:${port}`)
