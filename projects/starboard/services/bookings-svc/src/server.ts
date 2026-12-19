import { createDrizzlePermissionChecker } from "@workspace/auth"
import { createDrizzleDb } from "@workspace/db"
import postgres from "postgres"

import { createBookingsSvcApp } from "./app"

const port = Number(process.env.PORT ?? 5312)

const databaseUrl = process.env.DATABASE_URL
if (!databaseUrl) {
  throw new Error("DATABASE_URL is required for bookings-svc")
}

const sql = postgres(databaseUrl)
const db = createDrizzleDb(sql)
const permissions = createDrizzlePermissionChecker(db)

const app = createBookingsSvcApp({ permissions, db })

export default {
  port,
  fetch: app.fetch,
}

console.info(`[bookings-svc] listening on http://localhost:${port}`)
