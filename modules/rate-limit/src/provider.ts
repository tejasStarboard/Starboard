import type { CachePort } from "@workspace/cache"
import type { Container, ModuleProvider } from "@workspace/module-kit"

import { CacheRateLimitAdapter } from "./adapters/cache"
import { MemoryRateLimitAdapter } from "./adapters/memory"
import { RateLimitToken, type RateLimitPort } from "./port"

export type RateLimitModuleConfig =
  | { provider: "memory" }
  | { provider: "cache"; cache: CachePort }

export class RateLimitModule implements ModuleProvider {
  constructor(private readonly config: RateLimitModuleConfig) {}

  create(): RateLimitPort {
    if (this.config.provider === "cache") {
      return new CacheRateLimitAdapter(this.config.cache)
    }
    return new MemoryRateLimitAdapter()
  }

  register(container: Container): void {
    container.bind(RateLimitToken, this.create())
  }
}
