import { createDrizzlePermissionChecker } from "@workspace/auth"
import { CacheModule } from "@workspace/cache"
import { createDrizzleDb } from "@workspace/db"
import { FxModule } from "@workspace/fx"
import { JobsModule } from "@workspace/jobs"
import { StorageModule } from "@workspace/storage"
import postgres from "postgres"

import { createQuotesSvcApp } from "./app"

const port = Number(process.env.PORT ?? 5300)

const databaseUrl = process.env.DATABASE_URL
if (!databaseUrl) {
  throw new Error("DATABASE_URL is required for quotes-svc")
}

const sql = postgres(databaseUrl)
const db = createDrizzleDb(sql)
const permissions = createDrizzlePermissionChecker(db)

const useDbos = process.env.JOBS_PROVIDER === "dbos"
const jobs = useDbos
  ? new JobsModule({
      provider: "dbos",
      databaseUrl,
      workflowName: "quote.pdf",
    }).create()
  : new JobsModule({ provider: "memory" }).create()

const useS3 =
  Boolean(process.env.S3_BUCKET) &&
  Boolean(process.env.S3_ACCESS_KEY_ID) &&
  Boolean(process.env.S3_SECRET_ACCESS_KEY)

const storage = useS3
  ? new StorageModule({
      provider: "s3",
      endpoint: process.env.S3_ENDPOINT,
      region: process.env.S3_REGION ?? "us-east-1",
      bucket: process.env.S3_BUCKET!,
      accessKeyId: process.env.S3_ACCESS_KEY_ID!,
      secretAccessKey: process.env.S3_SECRET_ACCESS_KEY!,
    }).create()
  : new StorageModule({ provider: "memory" }).create()

const { UPSTASH_REDIS_REST_URL, UPSTASH_REDIS_REST_TOKEN } = process.env
const cache = new CacheModule(
  process.env.CACHE_PROVIDER === "upstash" &&
    UPSTASH_REDIS_REST_URL &&
    UPSTASH_REDIS_REST_TOKEN
    ? {
        provider: "upstash",
        url: UPSTASH_REDIS_REST_URL,
        token: UPSTASH_REDIS_REST_TOKEN,
      }
    : { provider: "memory" }
).create()

const app = createQuotesSvcApp({
  fx: new FxModule({ cache }).create(),
  permissions,
  db,
  internalToken: process.env.QUOTES_INTERNAL_TOKEN ?? null,
  jobs,
  storage,
  runPdfInline: !useDbos,
})

export default {
  port,
  fetch: app.fetch,
}

console.info(`[quotes-svc] listening on http://localhost:${port}`)
console.info(
  `[quotes-svc] jobs=${useDbos ? "dbos" : "memory"} pdf=${useDbos ? "queued" : "inline"} storage=${useS3 ? "s3" : "memory"}`
)
