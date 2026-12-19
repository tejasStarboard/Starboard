import { launchDbOsRuntime } from "@workspace/jobs"

import { createBrowserWorkerApp } from "./app"
import { registerWorkflows } from "./workflows"

const port = Number(process.env.PORT ?? 5400)

registerWorkflows()

if (process.env.JOBS_PROVIDER === "dbos") {
  const databaseUrl = process.env.DATABASE_URL
  if (!databaseUrl) {
    throw new Error("JOBS_PROVIDER=dbos requires DATABASE_URL")
  }
  await launchDbOsRuntime({
    databaseUrl,
    appName: process.env.DBOS_APP_NAME ?? "starboard",
    queueName: process.env.DBOS_QUEUE_NAME ?? "default",
  })
  console.info(`[browser-worker] DBOS runtime launched`)
}

const app = createBrowserWorkerApp()

export default {
  port,
  fetch: app.fetch,
}

console.info(`[browser-worker] listening on http://localhost:${port}`)
