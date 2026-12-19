import type { JsonObject } from "@workspace/module-kit"
import {
  boolean,
  index,
  integer,
  jsonb,
  pgSchema,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core"

/** Feature flags — PostgreSQL schema `flags`. */
export const flagsSchema = pgSchema("flags")

export const flags = flagsSchema.table(
  "flags",
  {
    key: text("key").primaryKey(),
    enabled: boolean("enabled").notNull().default(false),
    description: text("description"),
    percentage: integer("percentage").notNull().default(0),
    rules: jsonb("rules").$type<JsonObject>(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [index("flags_enabled_idx").on(table.enabled)]
)

export const flagOverrides = flagsSchema.table(
  "flag_overrides",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    orgId: text("org_id").notNull(),
    key: text("key").notNull(),
    enabled: boolean("enabled").notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex("flag_overrides_org_key_uidx").on(table.orgId, table.key),
    index("flag_overrides_org_id_idx").on(table.orgId),
  ]
)

export type FlagsSchema = typeof flagsSchema
export type FlagRow = typeof flags.$inferSelect
export type FlagInsert = typeof flags.$inferInsert
export type FlagOverrideRow = typeof flagOverrides.$inferSelect
export type FlagOverrideInsert = typeof flagOverrides.$inferInsert
