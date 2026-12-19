import { createGeodataWorkerApp } from "./app"

const port = Number(process.env.PORT ?? 5401)
const app = createGeodataWorkerApp()

export default {
  port,
  fetch: app.fetch,
}

console.info(`[geodata-worker] listening on http://localhost:${port}`)
console.info(
  `[geodata-worker] registry load: pnpm --filter @workspace/geodata-worker job:load-registry -- ../../../../.tmp/geodata/data/code-list.csv --release <id>`
)
