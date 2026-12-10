import { createFeatureFlagsApp } from "./app"

const port = Number(process.env.PORT ?? 5202)
const app = createFeatureFlagsApp()

export default {
  port,
  fetch: app.fetch,
}

console.info(`[feature-flags] listening on http://localhost:${port}`)
