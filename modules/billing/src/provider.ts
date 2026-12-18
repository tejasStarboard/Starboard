import type { Db } from "@workspace/db"
import type { Container, ModuleProvider } from "@workspace/module-kit"

import { MemoryBillingAdapter } from "./adapters/memory"
import {
  StripeBillingAdapter,
  type StripeBillingOptions,
} from "./adapters/stripe"
import { BillingToken, type BillingPort } from "./port"

export type BillingModuleConfig =
  | { provider: "memory" }
  | ({ provider: "stripe"; db?: Db } & Omit<StripeBillingOptions, "db">)

export class BillingModule implements ModuleProvider {
  constructor(private readonly config: BillingModuleConfig) {}

  create(): BillingPort {
    if (this.config.provider === "stripe") {
      return new StripeBillingAdapter({
        secretKey: this.config.secretKey,
        webhookSecret: this.config.webhookSecret,
        db: this.config.db,
      })
    }
    return new MemoryBillingAdapter()
  }

  register(container: Container): void {
    container.bind(BillingToken, this.create())
  }
}
