import { boolean, index, text, timestamp, uuid } from "drizzle-orm/pg-core"

import { catalog } from "./catalog-schema"
import {
  detailsColumn,
  detailsGinIndex,
  detailsObjectCheck,
} from "./quotes-details"

export { catalog } from "./catalog-schema"

export const catalogStatuses = ["draft", "active", "expired"] as const

export type CatalogStatus = (typeof catalogStatuses)[number]

/**
 * Industry-agnostic catalog spine. Packs own product meaning in `details`.
 * Starboard stores freight rate contracts here.
 */
export const catalogItems = catalog.table(
  "items",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    orgId: text("org_id").notNull(),
    packId: text("pack_id").notNull(),
    kind: text("kind").notNull(),
    name: text("name").notNull(),
    status: text("status").notNull().default("draft"),
    isActive: boolean("is_active").notNull().default(true),
    validFrom: timestamp("valid_from", { withTimezone: true }),
    validTo: timestamp("valid_to", { withTimezone: true }),
    details: detailsColumn(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("catalog_items_org_id_idx").on(table.orgId),
    index("catalog_items_org_kind_idx").on(table.orgId, table.kind),
    index("catalog_items_org_status_idx").on(table.orgId, table.status),
    index("catalog_items_org_active_idx").on(table.orgId, table.isActive),
    index("catalog_items_pack_id_idx").on(table.packId),
    detailsObjectCheck("catalog_items_details_object_chk", table.details),
    detailsGinIndex("catalog_items_details_gin_idx", table.details),
  ]
)

export type CatalogItemRow = typeof catalogItems.$inferSelect
export type CatalogItemInsert = typeof catalogItems.$inferInsert
