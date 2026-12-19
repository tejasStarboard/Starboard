import type { JsonObject } from "@workspace/module-kit"
import {
  index,
  jsonb,
  pgSchema,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core"

/** In-app / outbound notifications — PostgreSQL schema `notifications`. */
export const notificationsSchema = pgSchema("notifications")

export const notifications = notificationsSchema.table(
  "notifications",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id").notNull(),
    channel: text("channel").notNull(),
    template: text("template").notNull(),
    subject: text("subject"),
    payload: jsonb("payload").$type<JsonObject>(),
    status: text("status").notNull().default("pending"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("notifications_user_id_idx").on(table.userId),
    index("notifications_channel_idx").on(table.channel),
    index("notifications_created_at_idx").on(table.createdAt),
  ]
)

export type NotificationsSchema = typeof notificationsSchema
export type NotificationRow = typeof notifications.$inferSelect
export type NotificationInsert = typeof notifications.$inferInsert
