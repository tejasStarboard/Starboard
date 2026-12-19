import type { JsonObject } from "@workspace/module-kit"
import { sql } from "drizzle-orm"
import {
  check,
  index,
  jsonb,
  pgSchema,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core"

import { organizations } from "./auth"

/**
 * Org-scoped integration credential metadata — PostgreSQL schema `credentials`.
 * Secrets live in Vault at `vaultPath`. Never store username/password here.
 * Products put credential-specific identity in `metadata` (Starboard carriers
 * store `{ kind: "carrier", slug }`).
 */
export const credentialsSchema = pgSchema("credentials")

export const organizationCredentials = credentialsSchema.table(
  "organization_credentials",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    /** Product-owned identity and extra fields for this credential. */
    metadata: jsonb("metadata")
      .$type<JsonObject>()
      .notNull()
      .default(sql`'{}'::jsonb`),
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
    uniqueIndex("org_credentials_org_vault_path_uidx").on(
      table.organizationId,
      table.vaultPath
    ),
    index("org_credentials_organization_id_idx").on(table.organizationId),
    index("org_credentials_metadata_gin_idx").using(
      "gin",
      sql`${table.metadata} jsonb_path_ops`
    ),
    check(
      "organization_credentials_metadata_object_chk",
      sql`jsonb_typeof(${table.metadata}) = 'object'`
    ),
  ]
)

export type CredentialsSchema = typeof credentialsSchema
export type OrganizationCredentialRow =
  typeof organizationCredentials.$inferSelect
export type OrganizationCredentialInsert =
  typeof organizationCredentials.$inferInsert
