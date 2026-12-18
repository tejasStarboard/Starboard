import { createAnalyticsSvcApp } from "./app"

const port = Number(process.env.PORT ?? 5307)
const app = createAnalyticsSvcApp()

export default {
  port,
  fetch: app.fetch,
}

console.info(`[analytics-svc] listening on http://localhost:${port}`)
