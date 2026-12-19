import type { JsonObject } from "@workspace/module-kit"
import {
  index,
  integer,
  jsonb,
  pgSchema,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core"

/** Durable usage metering — PostgreSQL schema `usage`. */
export const usage = pgSchema("usage")

export const usageEvents = usage.table(
  "usage_events",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    tenantId: text("tenant_id").notNull(),
    metric: text("metric").notNull(),
    quantity: integer("quantity").notNull().default(1),
    properties: jsonb("properties").$type<JsonObject>(),
    at: timestamp("at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("usage_events_tenant_metric_at_idx").on(
      table.tenantId,
      table.metric,
      table.at
    ),
  ]
)

export type UsageSchema = typeof usage
export type UsageEventRow = typeof usageEvents.$inferSelect
export type UsageEventInsert = typeof usageEvents.$inferInsert
