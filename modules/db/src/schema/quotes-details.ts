import type { JsonObject } from "@workspace/module-kit"
import { sql } from "drizzle-orm"
import { check, index, jsonb, type AnyPgColumn } from "drizzle-orm/pg-core"

/** Product payload stored beside kernel identity and money columns. */
export function detailsColumn() {
  return jsonb("details")
    .$type<JsonObject>()
    .notNull()
    .default(sql`'{}'::jsonb`)
}

export function detailsObjectCheck(name: string, column: AnyPgColumn) {
  return check(name, sql`jsonb_typeof(${column}) = 'object'`)
}

export function detailsGinIndex(name: string, column: AnyPgColumn) {
  return index(name).using("gin", sql`${column} jsonb_path_ops`)
}
