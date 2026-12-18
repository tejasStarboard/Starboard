import { DeployModule, DeployAdapterToken } from "@workspace/deploy-kit"
import { createContainer } from "@workspace/module-kit"

async function main() {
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

  if (!adapter.apply) {
    throw new Error(`Adapter ${adapter.name} has no apply()`)
  }

  await adapter.apply(plan)
  console.info(`[deploy:apply] ${adapter.name} complete`)
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err)
  process.exit(1)
})
