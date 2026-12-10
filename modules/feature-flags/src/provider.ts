import type { Container, ModuleProvider } from "@workspace/module-kit"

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

export class FeatureFlagsModule implements ModuleProvider {
  constructor(private readonly config: FeatureFlagsModuleConfig) {}

  create(): FeatureFlagsPort {
    if (this.config.provider === "http") {
      return new HttpFeatureFlagsAdapter({ baseUrl: this.config.baseUrl })
    }
    return new MemoryFeatureFlagsAdapter(this.config.seed)
  }

  register(container: Container): void {
    container.bind(FeatureFlagsToken, this.create())
  }
}
