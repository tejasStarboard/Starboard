import {
  index,
  integer,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core"

import { bookings } from "./bookings-schema"
import {
  detailsColumn,
  detailsGinIndex,
  detailsObjectCheck,
} from "./quotes-details"
import { quoteRecords } from "./quotes"

export { bookings } from "./bookings-schema"

/**
 * Industry-agnostic booking spine. Packs own product meaning in `details`.
 * Quote rows stay commercial; this schema owns booking state.
 */
export const bookingRecords = bookings.table(
  "bookings",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    orgId: text("org_id").notNull(),
    quoteId: uuid("quote_id")
      .notNull()
      .references(() => quoteRecords.id, { onDelete: "cascade" }),
    packId: text("pack_id").notNull(),
    status: text("status").notNull().default("requested"),
    details: detailsColumn(),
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
    index("bookings_pack_id_idx").on(table.packId),
    index("bookings_status_idx").on(table.orgId, table.status),
    detailsObjectCheck("bookings_details_object_chk", table.details),
    detailsGinIndex("bookings_details_gin_idx", table.details),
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
    details: detailsColumn(),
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
    detailsObjectCheck("booking_amendments_details_object_chk", table.details),
  ]
)

export type BookingRecordRow = typeof bookingRecords.$inferSelect
export type BookingRecordInsert = typeof bookingRecords.$inferInsert
export type BookingAmendmentRow = typeof bookingAmendments.$inferSelect
export type BookingAmendmentInsert = typeof bookingAmendments.$inferInsert
