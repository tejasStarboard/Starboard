import type { JsonObject } from "@workspace/module-kit"
import {
  index,
  jsonb,
  pgSchema,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core"

/** MS Graph / mailbox ingest — PostgreSQL schema `email_sync`. */
export const emailSync = pgSchema("email_sync")

export const mailboxes = emailSync.table(
  "mailboxes",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    orgId: text("org_id").notNull(),
    provider: text("provider").notNull().default("ms_graph"),
    emailAddress: text("email_address").notNull(),
    /** Shared secret echoed in Graph clientState; never expose to clients. */
    clientState: text("client_state").notNull(),
    /** User attributed on RFQs created from this mailbox. */
    ownerUserId: text("owner_user_id"),
    status: text("status").notNull().default("active"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex("mailboxes_provider_email_uidx").on(
      table.provider,
      table.emailAddress
    ),
    index("mailboxes_org_id_idx").on(table.orgId),
  ]
)

export const inboundNotifications = emailSync.table(
  "inbound_notifications",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    mailboxId: uuid("mailbox_id")
      .notNull()
      .references(() => mailboxes.id, { onDelete: "cascade" }),
    provider: text("provider").notNull(),
    subscriptionId: text("subscription_id"),
    changeType: text("change_type"),
    resource: text("resource"),
    resourceData: jsonb("resource_data").$type<JsonObject>(),
    clientStateOk: text("client_state_ok"),
    status: text("status").notNull().default("received"),
    jobId: text("job_id"),
    errorMessage: text("error_message"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    processedAt: timestamp("processed_at", { withTimezone: true }),
  },
  (table) => [
    index("inbound_notifications_mailbox_id_idx").on(table.mailboxId),
    index("inbound_notifications_status_idx").on(table.status),
  ]
)

export const emailMessages = emailSync.table(
  "email_messages",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    orgId: text("org_id").notNull(),
    mailboxId: uuid("mailbox_id")
      .notNull()
      .references(() => mailboxes.id, { onDelete: "cascade" }),
    notificationId: uuid("notification_id").references(
      () => inboundNotifications.id,
      { onDelete: "set null" }
    ),
    providerMessageId: text("provider_message_id"),
    subject: text("subject"),
    fromAddress: text("from_address"),
    fromName: text("from_name"),
    receivedAt: timestamp("received_at", { withTimezone: true }),
    bodyPreview: text("body_preview"),
    storageKey: text("storage_key"),
    quoteId: uuid("quote_id"),
    rfqId: uuid("rfq_id"),
    rawPayload: jsonb("raw_payload").$type<JsonObject>(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("email_messages_org_id_idx").on(table.orgId),
    index("email_messages_mailbox_id_idx").on(table.mailboxId),
    uniqueIndex("email_messages_provider_msg_uidx").on(
      table.mailboxId,
      table.providerMessageId
    ),
  ]
)

export type EmailSyncSchema = typeof emailSync
export type MailboxRow = typeof mailboxes.$inferSelect
export type MailboxInsert = typeof mailboxes.$inferInsert
export type InboundNotificationRow = typeof inboundNotifications.$inferSelect
export type InboundNotificationInsert = typeof inboundNotifications.$inferInsert
export type EmailMessageRow = typeof emailMessages.$inferSelect
export type EmailMessageInsert = typeof emailMessages.$inferInsert
