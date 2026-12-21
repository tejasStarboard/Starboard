import { sql } from "drizzle-orm"
import {
  boolean,
  check,
  foreignKey,
  index,
  integer,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  type AnyPgColumn,
} from "drizzle-orm/pg-core"

import { packsSchema } from "./packs-schema"
import { detailsColumn, detailsObjectCheck } from "./quotes-details"

export { packsSchema } from "./packs-schema"

export const packKinds = ["quote", "booking", "catalog", "crm"] as const
export type PackKind = (typeof packKinds)[number]

function packKindCheck(name: string, column: AnyPgColumn) {
  return check(name, sql`${column} in ('quote', 'booking', 'catalog', 'crm')`)
}

/** Shipped pack catalog, e.g. Starboard quote `freight`, booking `freight`, catalog `freight`, and CRM `freight`. */
export const packs = packsSchema.table(
  "packs",
  {
    kind: text("kind").notNull(),
    id: text("id").notNull(),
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
  (table) => [
    primaryKey({ columns: [table.kind, table.id], name: "packs_kind_id_pk" }),
    packKindCheck("packs_kind_chk", table.kind),
    detailsObjectCheck("packs_details_object_chk", table.details),
  ]
)

/** Packs installed for an organization. */
export const orgPacks = packsSchema.table(
  "org_packs",
  {
    orgId: text("org_id").notNull(),
    packKind: text("pack_kind").notNull(),
    packId: text("pack_id").notNull(),
    isDefault: boolean("is_default").notNull().default(false),
    installedAt: timestamp("installed_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex("org_packs_org_kind_pack_uidx").on(
      table.orgId,
      table.packKind,
      table.packId
    ),
    index("org_packs_org_id_idx").on(table.orgId),
    index("org_packs_pack_idx").on(table.packKind, table.packId),
    packKindCheck("org_packs_kind_chk", table.packKind),
    foreignKey({
      columns: [table.packKind, table.packId],
      foreignColumns: [packs.kind, packs.id],
      name: "org_packs_pack_fk",
    }).onDelete("cascade"),
  ]
)

export const objectDefs = packsSchema.table(
  "object_defs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    packKind: text("pack_kind").notNull(),
    packId: text("pack_id").notNull(),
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
    uniqueIndex("object_defs_pack_key_uidx").on(
      table.packKind,
      table.packId,
      table.key
    ),
    index("object_defs_pack_idx").on(table.packKind, table.packId),
    packKindCheck("object_defs_kind_chk", table.packKind),
    detailsObjectCheck("object_defs_details_object_chk", table.details),
    foreignKey({
      columns: [table.packKind, table.packId],
      foreignColumns: [packs.kind, packs.id],
      name: "object_defs_pack_fk",
    }).onDelete("cascade"),
  ]
)

export const fieldDefs = packsSchema.table(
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

export const layouts = packsSchema.table(
  "layouts",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    packKind: text("pack_kind").notNull(),
    packId: text("pack_id").notNull(),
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
    uniqueIndex("layouts_pack_key_uidx").on(
      table.packKind,
      table.packId,
      table.key
    ),
    index("layouts_pack_idx").on(table.packKind, table.packId),
    packKindCheck("layouts_pack_kind_chk", table.packKind),
    detailsObjectCheck("layouts_details_object_chk", table.details),
    foreignKey({
      columns: [table.packKind, table.packId],
      foreignColumns: [packs.kind, packs.id],
      name: "layouts_pack_fk",
    }).onDelete("cascade"),
  ]
)

export type PackRow = typeof packs.$inferSelect
export type PackInsert = typeof packs.$inferInsert
export type OrgPackRow = typeof orgPacks.$inferSelect
export type OrgPackInsert = typeof orgPacks.$inferInsert
export type ObjectDefRow = typeof objectDefs.$inferSelect
export type ObjectDefInsert = typeof objectDefs.$inferInsert
export type FieldDefRow = typeof fieldDefs.$inferSelect
export type FieldDefInsert = typeof fieldDefs.$inferInsert
export type LayoutRow = typeof layouts.$inferSelect
export type LayoutInsert = typeof layouts.$inferInsert
