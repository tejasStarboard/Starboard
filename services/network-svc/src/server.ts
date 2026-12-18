import { createNetworkSvcApp } from "./app"

const port = Number(process.env.PORT ?? 5305)
const app = createNetworkSvcApp()

export default {
  port,
  fetch: app.fetch,
}

console.info(`[network-svc] listening on http://localhost:${port}`)
