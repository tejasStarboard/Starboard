import {
  index,
  integer,
  pgSchema,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core"

/** Billing entitlements + webhook idempotency — PostgreSQL schema `billing`. */
export const billing = pgSchema("billing")

export const entitlements = billing.table(
  "entitlements",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    orgId: text("org_id"),
    customerId: text("customer_id"),
    plan: text("plan").notNull().default("free"),
    seats: integer("seats"),
    stripeCustomerId: text("stripe_customer_id"),
    stripeSubscriptionId: text("stripe_subscription_id"),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("entitlements_org_id_idx").on(table.orgId),
    index("entitlements_customer_id_idx").on(table.customerId),
    uniqueIndex("entitlements_stripe_customer_uidx").on(table.stripeCustomerId),
  ]
)

export const webhookEvents = billing.table(
  "webhook_events",
  {
    id: text("id").primaryKey(),
    type: text("type").notNull(),
    processedAt: timestamp("processed_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [index("webhook_events_type_idx").on(table.type)]
)

export type BillingSchema = typeof billing
export type EntitlementRow = typeof entitlements.$inferSelect
export type EntitlementInsert = typeof entitlements.$inferInsert
export type BillingWebhookEventRow = typeof webhookEvents.$inferSelect
export type BillingWebhookEventInsert = typeof webhookEvents.$inferInsert
