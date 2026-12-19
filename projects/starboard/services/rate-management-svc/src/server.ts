import { createRateManagementSvcApp } from "./app"

const port = Number(process.env.PORT ?? 5302)
const app = createRateManagementSvcApp()

export default {
  port,
  fetch: app.fetch,
}

console.info(`[rate-management-svc] listening on http://localhost:${port}`)
