import { drizzle } from "drizzle-orm/postgres-js"
import type postgres from "postgres"

import type { DbFactory } from "../port"
import * as schema from "../auth-schema"

export function createDrizzleDb(client: postgres.Sql) {
  return drizzle(client, { schema })
}

export type Db = ReturnType<typeof createDrizzleDb>

export class DrizzleDbAdapter implements DbFactory {
  create(client: postgres.Sql): Db {
    return createDrizzleDb(client)
  }
}
