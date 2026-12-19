import type { JsonObject } from "@workspace/module-kit"
import { sql } from "drizzle-orm"
import {
  check,
  index,
  integer,
  jsonb,
  pgSchema,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core"

import { quoteRecords } from "./quotes"

/** Freight bookings. Quote rows stay commercial; this schema owns booking state. */
export const bookings = pgSchema("bookings")

export const bookingRecords = bookings.table(
  "bookings",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    orgId: text("org_id").notNull(),
    quoteId: uuid("quote_id")
      .notNull()
      .references(() => quoteRecords.id, { onDelete: "cascade" }),
    mode: text("mode").notNull(),
    carrierSlug: text("carrier_slug").notNull(),
    status: text("status").notNull().default("requested"),
    form: jsonb("form")
      .$type<JsonObject>()
      .notNull()
      .default(sql`'{}'::jsonb`),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("bookings_org_id_idx").on(table.orgId),
    index("bookings_quote_id_idx").on(table.quoteId),
    index("bookings_status_idx").on(table.orgId, table.status),
    check(
      "bookings_form_object_chk",
      sql`jsonb_typeof(${table.form}) = 'object'`
    ),
  ]
)

export const bookingAmendments = bookings.table(
  "booking_amendments",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    bookingId: uuid("booking_id")
      .notNull()
      .references(() => bookingRecords.id, { onDelete: "cascade" }),
    revision: integer("revision").notNull(),
    status: text("status").notNull(),
    form: jsonb("form")
      .$type<JsonObject>()
      .notNull()
      .default(sql`'{}'::jsonb`),
    reason: text("reason"),
    createdByUserId: text("created_by_user_id"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex("booking_amendments_booking_revision_uidx").on(
      table.bookingId,
      table.revision
    ),
    index("booking_amendments_booking_id_idx").on(table.bookingId),
    check(
      "booking_amendments_form_object_chk",
      sql`jsonb_typeof(${table.form}) = 'object'`
    ),
  ]
)

export type BookingRecordRow = typeof bookingRecords.$inferSelect
export type BookingRecordInsert = typeof bookingRecords.$inferInsert
export type BookingAmendmentRow = typeof bookingAmendments.$inferSelect
export type BookingAmendmentInsert = typeof bookingAmendments.$inferInsert
