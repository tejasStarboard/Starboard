import type { Db } from "@workspace/db"
import type { Container, ModuleProvider } from "@workspace/module-kit"

import { DrizzleFeatureFlagsAdapter } from "./adapters/drizzle"
import { HttpFeatureFlagsAdapter } from "./adapters/http"
import { MemoryFeatureFlagsAdapter } from "./adapters/memory"
import {
  FeatureFlagsToken,
  type FeatureFlagsPort,
  type FlagDefinition,
} from "./port"

export type FeatureFlagsModuleConfig =
  | { provider: "memory"; seed?: FlagDefinition[] }
  | { provider: "http"; baseUrl: string }
  | { provider: "drizzle"; db: Db }

export class FeatureFlagsModule implements ModuleProvider {
  constructor(private readonly config: FeatureFlagsModuleConfig) {}

  create(): FeatureFlagsPort {
    if (this.config.provider === "http") {
      return new HttpFeatureFlagsAdapter({ baseUrl: this.config.baseUrl })
    }
    if (this.config.provider === "drizzle") {
      return new DrizzleFeatureFlagsAdapter(this.config.db)
    }
    return new MemoryFeatureFlagsAdapter(this.config.seed)
  }

  register(container: Container): void {
    container.bind(FeatureFlagsToken, this.create())
  }
}
