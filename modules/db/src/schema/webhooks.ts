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

/** Outbound customer webhooks — PostgreSQL schema `webhooks`. */
export const webhooks = pgSchema("webhooks")

export const webhookEndpoints = webhooks.table(
  "endpoints",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    orgId: text("org_id").notNull(),
    url: text("url").notNull(),
    secret: text("secret").notNull(),
    disabledAt: timestamp("disabled_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [index("webhook_endpoints_org_id_idx").on(table.orgId)]
)

export const webhookDeliveries = webhooks.table(
  "deliveries",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    endpointId: uuid("endpoint_id").notNull(),
    event: text("event").notNull(),
    payload: jsonb("payload").$type<JsonObject>(),
    status: text("status").notNull().default("pending"),
    attempts: integer("attempts").notNull().default(0),
    lastError: text("last_error"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("webhook_deliveries_endpoint_id_idx").on(table.endpointId),
    index("webhook_deliveries_status_idx").on(table.status),
  ]
)

export type WebhooksSchema = typeof webhooks
export type WebhookEndpointRow = typeof webhookEndpoints.$inferSelect
export type WebhookEndpointInsert = typeof webhookEndpoints.$inferInsert
export type WebhookDeliveryRow = typeof webhookDeliveries.$inferSelect
export type WebhookDeliveryInsert = typeof webhookDeliveries.$inferInsert
