import { createCompanionSvcApp } from "./app"

const port = Number(process.env.PORT ?? 5309)
const app = createCompanionSvcApp()

export default {
  port,
  fetch: app.fetch,
}

console.info(`[companion-svc] listening on http://localhost:${port}`)
