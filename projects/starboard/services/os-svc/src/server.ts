import { createOsSvcApp } from "./app"

const port = Number(process.env.PORT ?? 5304)
const app = createOsSvcApp()

export default {
  port,
  fetch: app.fetch,
}

console.info(`[os-svc] listening on http://localhost:${port}`)
