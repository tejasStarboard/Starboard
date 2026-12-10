import { createCrmSvcApp } from "./app"

const port = Number(process.env.PORT ?? 5303)
const app = createCrmSvcApp()

export default {
  port,
  fetch: app.fetch,
}

console.info(`[crm-svc] listening on http://localhost:${port}`)
