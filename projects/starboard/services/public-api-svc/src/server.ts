import { createPublicApiSvcApp } from "./app"

const port = Number(process.env.PORT ?? 5308)
const app = createPublicApiSvcApp()

export default {
  port,
  fetch: app.fetch,
}

console.info(`[public-api-svc] listening on http://localhost:${port}`)
