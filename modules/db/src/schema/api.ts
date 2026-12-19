import {
  index,
  pgSchema,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core"

/** Partner / public API keys — PostgreSQL schema `api`. */
export const api = pgSchema("api")

export const apiKeys = api.table(
  "api_keys",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    /** sha256 hex of the secret key. */
    keyHash: text("key_hash").notNull(),
    /** Short public prefix for display (e.g. first 8 chars). */
    prefix: text("prefix").notNull(),
    tenantId: text("tenant_id").notNull(),
    name: text("name").notNull().default("default"),
    revokedAt: timestamp("revoked_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex("api_keys_key_hash_uidx").on(table.keyHash),
    index("api_keys_tenant_id_idx").on(table.tenantId),
  ]
)

export type ApiSchema = typeof api
export type ApiKeyRow = typeof apiKeys.$inferSelect
export type ApiKeyInsert = typeof apiKeys.$inferInsert
