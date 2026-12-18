import { createBillingSvcApp } from "./app"

const port = Number(process.env.PORT ?? 5306)
const app = createBillingSvcApp()

export default {
  port,
  fetch: app.fetch,
}

console.info(`[billing-svc] listening on http://localhost:${port}`)
