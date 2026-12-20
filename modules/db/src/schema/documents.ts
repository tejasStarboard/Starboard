import type { JsonObject } from "@workspace/module-kit"
import { sql } from "drizzle-orm"
import {
  boolean,
  check,
  index,
  jsonb,
  pgSchema,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core"

/** Pack-scoped document templates and reusable data sections. */
export const documents = pgSchema("documents")

const packKindCheck = (name: string) =>
  check(name, sql`"pack_kind" in ('quote', 'booking')`)

export const documentTemplates = documents.table(
  "templates",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    orgId: text("org_id").notNull(),
    packKind: text("pack_kind").notNull().default("quote"),
    packId: text("pack_id").notNull(),
    name: text("name").notNull(),
    isDefault: boolean("is_default").notNull().default(false),
    document: jsonb("document")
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
    index("templates_org_id_idx").on(table.orgId),
    index("templates_org_pack_idx").on(
      table.orgId,
      table.packKind,
      table.packId
    ),
    uniqueIndex("templates_org_pack_name_uidx").on(
      table.orgId,
      table.packKind,
      table.packId,
      table.name
    ),
    packKindCheck("templates_pack_kind_chk"),
    check(
      "templates_document_object_chk",
      sql`jsonb_typeof(${table.document}) = 'object'`
    ),
  ]
)

export const documentSections = documents.table(
  "sections",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    orgId: text("org_id").notNull(),
    packKind: text("pack_kind").notNull(),
    packId: text("pack_id").notNull(),
    collectionKey: text("collection_key").notNull(),
    name: text("name").notNull(),
    document: jsonb("document")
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
    index("sections_org_id_idx").on(table.orgId),
    index("sections_org_pack_idx").on(
      table.orgId,
      table.packKind,
      table.packId
    ),
    uniqueIndex("sections_org_pack_name_uidx").on(
      table.orgId,
      table.packKind,
      table.packId,
      table.name
    ),
    packKindCheck("sections_pack_kind_chk"),
    check(
      "sections_document_object_chk",
      sql`jsonb_typeof(${table.document}) = 'object'`
    ),
  ]
)

export type DocumentTemplateRow = typeof documentTemplates.$inferSelect
export type DocumentTemplateInsert = typeof documentTemplates.$inferInsert
export type DocumentSectionRow = typeof documentSections.$inferSelect
export type DocumentSectionInsert = typeof documentSections.$inferInsert
