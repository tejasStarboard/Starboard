import { createGatewayApp } from "./app"
import { bootstrapGateway } from "./bootstrap"

const modules = bootstrapGateway()
const app = createGatewayApp(modules)
const port = modules.env.GATEWAY_PORT

export default {
  port,
  fetch: app.fetch,
}

console.info(`[gateway] listening on http://localhost:${port}`)
