import { createDrizzleDb } from "@workspace/db"
import postgres from "postgres"

import { createGeodataSvcApp } from "./app"

const port = Number(process.env.PORT ?? 5311)

const databaseUrl = process.env.DATABASE_URL
if (!databaseUrl) {
  throw new Error("DATABASE_URL is required for geodata-svc")
}

const sql = postgres(databaseUrl)
const db = createDrizzleDb(sql)
const app = createGeodataSvcApp({ db })

export default {
  port,
  fetch: app.fetch,
}

console.info(`[geodata-svc] listening on http://localhost:${port}`)
