import { DeployModule, DeployAdapterToken } from "@workspace/deploy-kit"
import { createContainer } from "@workspace/module-kit"

const name = (process.argv[2] ?? "cloudflare") as "cloudflare" | "docker"
const container = createContainer()

new DeployModule({
  provider: name === "docker" ? "docker" : "cloudflare",
}).register(container)

const adapter = container.resolve(DeployAdapterToken)

const plan = adapter.plan({
  rootDir: process.cwd(),
  env: process.env,
})

console.log(JSON.stringify(plan, null, 2))
