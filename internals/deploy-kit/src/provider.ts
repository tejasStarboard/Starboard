import type { Container, ModuleProvider } from "@workspace/module-kit"

import { CloudflareDeployAdapter } from "./adapters/cloudflare"
import { DockerDeployAdapter } from "./adapters/docker"
import { DeployAdapterToken, type DeployAdapter } from "./port"

export type DeployModuleConfig = {
  provider: "cloudflare" | "docker"
}

export class DeployModule implements ModuleProvider {
  constructor(private readonly config: DeployModuleConfig) {}

  create(): DeployAdapter {
    if (this.config.provider === "docker") {
      return new DockerDeployAdapter()
    }
    return new CloudflareDeployAdapter()
  }

  register(container: Container): void {
    container.bind(DeployAdapterToken, this.create())
  }
}
