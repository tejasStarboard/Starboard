import type { Db } from "@workspace/db"
import type { Container, ModuleProvider } from "@workspace/module-kit"

import { DrizzleAuditAdapter } from "./adapters/drizzle"
import { DrizzleEntityHistoryAdapter } from "./adapters/entity-history-drizzle"
import { MemoryAuditAdapter } from "./adapters/memory"
import { MemoryEntityHistoryAdapter } from "./adapters/entity-history-memory"
import type { EntityHistoryPort } from "./entity-history"
import { AuditToken, type AuditPort } from "./port"

export type AuditModuleConfig =
  | { provider: "memory" }
  | { provider: "drizzle"; db: Db }

export class AuditModule implements ModuleProvider {
  constructor(private readonly config: AuditModuleConfig) {}

  create(): AuditPort {
    if (this.config.provider === "drizzle") {
      return new DrizzleAuditAdapter(this.config.db)
    }
    return new MemoryAuditAdapter()
  }

  createHistory(): EntityHistoryPort {
    if (this.config.provider === "drizzle") {
      return new DrizzleEntityHistoryAdapter(this.config.db)
    }
    return new MemoryEntityHistoryAdapter()
  }

  register(container: Container): void {
    container.bind(AuditToken, this.create())
  }
}
