import {
  boolean,
  index,
  integer,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core"

import { detailsColumn, detailsObjectCheck } from "./quotes-details"
import { quotes } from "./quotes-schema"

/** Shipped quoting pack, e.g. Starboard `freight`. */
export const quotePacks = quotes.table(
  "packs",
  {
    id: text("id").primaryKey(),
    label: text("label").notNull(),
    version: integer("version").notNull().default(1),
    details: detailsColumn(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [detailsObjectCheck("packs_details_object_chk", table.details)]
)

/** Packs installed for an organization. */
export const orgPacks = quotes.table(
  "org_packs",
  {
    orgId: text("org_id").notNull(),
    packId: text("pack_id")
      .notNull()
      .references(() => quotePacks.id, { onDelete: "cascade" }),
    isDefault: boolean("is_default").notNull().default(false),
    installedAt: timestamp("installed_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex("org_packs_org_pack_uidx").on(table.orgId, table.packId),
    index("org_packs_org_id_idx").on(table.orgId),
    index("org_packs_pack_id_idx").on(table.packId),
  ]
)

export const objectDefs = quotes.table(
  "object_defs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    packId: text("pack_id")
      .notNull()
      .references(() => quotePacks.id, { onDelete: "cascade" }),
    key: text("key").notNull(),
    label: text("label").notNull(),
    sortOrder: integer("sort_order").notNull().default(0),
    details: detailsColumn(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex("object_defs_pack_key_uidx").on(table.packId, table.key),
    index("object_defs_pack_id_idx").on(table.packId),
    detailsObjectCheck("object_defs_details_object_chk", table.details),
  ]
)

export const fieldDefs = quotes.table(
  "field_defs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    objectDefId: uuid("object_def_id")
      .notNull()
      .references(() => objectDefs.id, { onDelete: "cascade" }),
    key: text("key").notNull(),
    label: text("label").notNull(),
    fieldType: text("field_type").notNull().default("text"),
    required: boolean("required").notNull().default(false),
    filterable: boolean("filterable").notNull().default(false),
    hidden: boolean("hidden").notNull().default(false),
    sortOrder: integer("sort_order").notNull().default(0),
    details: detailsColumn(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex("field_defs_object_key_uidx").on(table.objectDefId, table.key),
    index("field_defs_object_def_id_idx").on(table.objectDefId),
    detailsObjectCheck("field_defs_details_object_chk", table.details),
  ]
)

export const layouts = quotes.table(
  "layouts",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    packId: text("pack_id")
      .notNull()
      .references(() => quotePacks.id, { onDelete: "cascade" }),
    key: text("key").notNull(),
    kind: text("kind").notNull(),
    details: detailsColumn(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex("layouts_pack_key_uidx").on(table.packId, table.key),
    index("layouts_pack_id_idx").on(table.packId),
    detailsObjectCheck("layouts_details_object_chk", table.details),
  ]
)

export type QuotePackRow = typeof quotePacks.$inferSelect
export type QuotePackInsert = typeof quotePacks.$inferInsert
export type OrgPackRow = typeof orgPacks.$inferSelect
export type OrgPackInsert = typeof orgPacks.$inferInsert
export type ObjectDefRow = typeof objectDefs.$inferSelect
export type ObjectDefInsert = typeof objectDefs.$inferInsert
export type FieldDefRow = typeof fieldDefs.$inferSelect
export type FieldDefInsert = typeof fieldDefs.$inferInsert
export type LayoutRow = typeof layouts.$inferSelect
export type LayoutInsert = typeof layouts.$inferInsert
