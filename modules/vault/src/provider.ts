import type { Container, ModuleProvider } from "@workspace/module-kit"

import {
  HashicorpVaultAdapter,
  type HashicorpVaultOptions,
} from "./adapters/hashicorp"
import { MemoryVaultAdapter } from "./adapters/memory"
import { VaultToken, type VaultPort } from "./port"

export type VaultModuleConfig =
  | { provider: "memory"; seed?: Record<string, string> }
  | ({ provider: "hashicorp" } & HashicorpVaultOptions)

export class VaultModule implements ModuleProvider {
  constructor(private readonly config: VaultModuleConfig) {}

  create(): VaultPort {
    if (this.config.provider === "hashicorp") {
      return new HashicorpVaultAdapter({
        address: this.config.address,
        token: this.config.token,
        mount: this.config.mount,
        http: this.config.http,
      })
    }
    return new MemoryVaultAdapter(this.config.seed)
  }

  register(container: Container): void {
    container.bind(VaultToken, this.create())
  }
}
