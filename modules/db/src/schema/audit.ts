import type { JsonObject } from "@workspace/module-kit"
import {
  index,
  jsonb,
  pgSchema,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core"

/** Rebuildable entity history — PostgreSQL schema `audit`. */
export const audit = pgSchema("audit")

/**
 * Generic reverse-diff history for any entity.
 * The live entity is the source of truth; older points rebuild by applying
 * newer reverse diffs in order.
 */
export const entityHistory = audit.table(
  "entity_history",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    orgId: text("org_id").notNull(),
    entityType: text("entity_type").notNull(),
    entityId: text("entity_id").notNull(),
    action: text("action").notNull(),
    actor: text("actor"),
    payload: jsonb("payload").$type<JsonObject>(),
    /** Reverse diff from the document after this action to the document before it. */
    diff: jsonb("diff").$type<JsonObject>(),
    /** Optional legacy full document; unused for new rows. */
    snapshot: jsonb("snapshot").$type<JsonObject>(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("entity_history_entity_idx").on(
      table.orgId,
      table.entityType,
      table.entityId
    ),
    index("entity_history_created_at_idx").on(table.createdAt),
  ]
)

export type AuditSchema = typeof audit
export type EntityHistoryRow = typeof entityHistory.$inferSelect
export type EntityHistoryInsert = typeof entityHistory.$inferInsert
