import type { Container, ModuleProvider } from "@workspace/module-kit"

import { MemoryCacheAdapter } from "./adapters/memory"
import {
  UpstashCacheAdapter,
  type UpstashCacheOptions,
} from "./adapters/upstash"
import { CacheToken, type CachePort } from "./port"

export type CacheModuleConfig =
  | { provider: "memory" }
  | ({ provider: "upstash" } & UpstashCacheOptions)

export class CacheModule implements ModuleProvider {
  constructor(private readonly config: CacheModuleConfig) {}

  create(): CachePort {
    if (this.config.provider === "upstash") {
      return UpstashCacheAdapter.fromOptions({
        url: this.config.url,
        token: this.config.token,
      })
    }
    return new MemoryCacheAdapter()
  }

  register(container: Container): void {
    container.bind(CacheToken, this.create())
  }
}
