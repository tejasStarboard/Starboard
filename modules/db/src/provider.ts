import type { Container, ModuleProvider } from "@workspace/module-kit"
import type postgres from "postgres"

import { DrizzleDbAdapter } from "./adapters/drizzle"
import { DbToken, type Db, type DbFactory } from "./port"

export type DbModuleConfig = {
  client: postgres.Sql
  factory?: DbFactory
}

export class DbModule implements ModuleProvider {
  constructor(private readonly config: DbModuleConfig) {}

  create(): Db {
    const factory = this.config.factory ?? new DrizzleDbAdapter()
    return factory.create(this.config.client)
  }

  register(container: Container): void {
    container.bind(DbToken, this.create())
  }
}
