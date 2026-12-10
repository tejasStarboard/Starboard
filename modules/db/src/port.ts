import { InjectionToken } from "@workspace/module-kit"
import type postgres from "postgres"

import type { Db } from "./adapters/drizzle"

export type { Db }

export interface DbFactory {
  create(client: postgres.Sql): Db
}

export const DbToken = new InjectionToken<Db>("Db")
