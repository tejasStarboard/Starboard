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

/** Pack-scoped document templates. Independent of the quotes schema. */
export const documents = pgSchema("documents")

export const documentTemplates = documents.table(
  "templates",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    orgId: text("org_id").notNull(),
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
    index("templates_org_pack_idx").on(table.orgId, table.packId),
    uniqueIndex("templates_org_pack_name_uidx").on(
      table.orgId,
      table.packId,
      table.name
    ),
    check(
      "templates_document_object_chk",
      sql`jsonb_typeof(${table.document}) = 'object'`
    ),
  ]
)

export type DocumentTemplateRow = typeof documentTemplates.$inferSelect
export type DocumentTemplateInsert = typeof documentTemplates.$inferInsert
