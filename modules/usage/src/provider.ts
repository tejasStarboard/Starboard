import type { Db } from "@workspace/db"
import type { Container, ModuleProvider } from "@workspace/module-kit"

import { DrizzleUsageAdapter } from "./adapters/drizzle"
import { MemoryUsageAdapter } from "./adapters/memory"
import { UsageToken, type UsagePort } from "./port"

export type UsageModuleConfig =
  | { provider: "memory" }
  | { provider: "drizzle"; db: Db }

export class UsageModule implements ModuleProvider {
  constructor(private readonly config: UsageModuleConfig) {}

  create(): UsagePort {
    if (this.config.provider === "drizzle") {
      return new DrizzleUsageAdapter(this.config.db)
    }
    return new MemoryUsageAdapter()
  }

  register(container: Container): void {
    container.bind(UsageToken, this.create())
  }
}
