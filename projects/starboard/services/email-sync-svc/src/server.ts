import { createDrizzleDb } from "@workspace/db"
import { JobsModule } from "@workspace/jobs"
import postgres from "postgres"

import { createEmailSyncSvcApp } from "./app"

const port = Number(process.env.PORT ?? 5310)

const databaseUrl = process.env.DATABASE_URL
if (!databaseUrl) {
  throw new Error("DATABASE_URL is required for email-sync-svc")
}

const sql = postgres(databaseUrl)
const db = createDrizzleDb(sql)

// Queue to DBOS when configured; otherwise extract runs inline after 202.
const useDbos = process.env.JOBS_PROVIDER === "dbos"
const jobs = useDbos
  ? new JobsModule({
      provider: "dbos",
      databaseUrl,
      workflowName: "email.extract",
    }).create()
  : new JobsModule({ provider: "memory" }).create()

const runExtractInline = !useDbos

const app = createEmailSyncSvcApp({
  db,
  jobs,
  quotesSvcUrl: process.env.QUOTES_SVC_SERVICE_URL ?? "http://localhost:5300",
  internalToken: process.env.QUOTES_INTERNAL_TOKEN ?? null,
  runExtractInline,
})

export default {
  port,
  fetch: app.fetch,
}

console.info(`[email-sync-svc] listening on http://localhost:${port}`)
console.info(
  `[email-sync-svc] jobs=${useDbos ? "dbos" : "memory"} extract=${runExtractInline ? "inline" : "queued"}`
)
