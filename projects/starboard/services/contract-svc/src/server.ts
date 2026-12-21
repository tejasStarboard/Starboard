import { createDrizzlePermissionChecker } from "@workspace/auth"
import { createDrizzleDb } from "@workspace/db"
import postgres from "postgres"

import { createContractSvcApp } from "./app"

const port = Number(process.env.PORT ?? 5302)

const databaseUrl = process.env.DATABASE_URL
if (!databaseUrl) {
  throw new Error("DATABASE_URL is required for contract-svc")
}

const sql = postgres(databaseUrl)
const db = createDrizzleDb(sql)
const permissions = createDrizzlePermissionChecker(db)
const app = createContractSvcApp({ permissions, db })

export default {
  port,
  fetch: app.fetch,
}

console.info(`[contract-svc] listening on http://localhost:${port}`)
