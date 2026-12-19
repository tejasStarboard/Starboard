import { relations } from "drizzle-orm"
import {
  boolean,
  index,
  integer,
  pgSchema,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from "drizzle-orm/pg-core"

import { organizations } from "./auth"

/** Carrier catalog + org credential metadata — PostgreSQL schema `carriers`. */
export const carriersSchema = pgSchema("carriers")

/** Global carrier portal catalog. Seeded; product UI does not add/remove rows. */
export const carriers = carriersSchema.table(
  "carriers",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    slug: text("slug").notNull(),
    name: text("name").notNull(),
    /** Shipment mode, e.g. FCL / LCL. */
    type: varchar("type", { length: 10 }).notNull().default("FCL"),
    sortOrder: integer("sort_order").notNull(),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [uniqueIndex("carriers_slug_uidx").on(table.slug)]
)

/**
 * Org-scoped carrier credential metadata. Secrets live in Vault at `vaultPath`.
 * Never store username/password here.
 * `organizationId` references `auth.organizations` (cross-schema).
 */
export const organizationCarrierCredentials = carriersSchema.table(
  "organization_carrier_credentials",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    carrierId: uuid("carrier_id")
      .notNull()
      .references(() => carriers.id, { onDelete: "restrict" }),
    vaultPath: text("vault_path").notNull(),
    configuredAt: timestamp("configured_at", { withTimezone: true }),
    updatedByUserId: text("updated_by_user_id"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex("org_carrier_creds_org_carrier_uidx").on(
      table.organizationId,
      table.carrierId
    ),
    index("org_carrier_creds_organization_id_idx").on(table.organizationId),
  ]
)

export const carriersRelations = relations(carriers, ({ many }) => ({
  organizationCredentials: many(organizationCarrierCredentials),
}))

export const organizationCarrierCredentialsRelations = relations(
  organizationCarrierCredentials,
  ({ one }) => ({
    organization: one(organizations, {
      fields: [organizationCarrierCredentials.organizationId],
      references: [organizations.id],
    }),
    carrier: one(carriers, {
      fields: [organizationCarrierCredentials.carrierId],
      references: [carriers.id],
    }),
  })
)

export type CarriersSchema = typeof carriersSchema
export type CarrierRow = typeof carriers.$inferSelect
export type CarrierInsert = typeof carriers.$inferInsert
export type OrganizationCarrierCredentialRow =
  typeof organizationCarrierCredentials.$inferSelect
export type OrganizationCarrierCredentialInsert =
  typeof organizationCarrierCredentials.$inferInsert
