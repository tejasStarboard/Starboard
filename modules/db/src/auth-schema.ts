import type { JsonObject } from "@workspace/module-kit"
import { relations } from "drizzle-orm"
import {
  boolean,
  index,
  integer,
  jsonb,
  pgSchema,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from "drizzle-orm/pg-core"

/** PostgreSQL `auth` schema. Generate SQL with `pnpm db:generate`. */
export const auth = pgSchema("auth")

export const user = auth.table("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").default(false).notNull(),
  image: text("image"),
  timezone: text("timezone"),
  weekStartsOn: text("week_starts_on"),
  notifyQuotes: boolean("notify_quotes"),
  notifyTeam: boolean("notify_team"),
  notifyProduct: boolean("notify_product"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .$onUpdate(() => /* @__PURE__ */ new Date())
    .notNull(),
})

export const session = auth.table(
  "session",
  {
    id: text("id").primaryKey(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    token: text("token").notNull().unique(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .$onUpdate(() => /* @__PURE__ */ new Date())
      .notNull(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    /** Active org id (app `organizations.id`); not an auth FK. */
    activeOrganizationId: text("active_organization_id"),
    /** Active membership id (app `members.id`); not an auth FK. */
    memberId: text("member_id"),
  },
  (table) => [index("session_userId_idx").on(table.userId)]
)

export const account = auth.table(
  "account",
  {
    id: text("id").primaryKey(),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: timestamp("access_token_expires_at", {
      withTimezone: true,
    }),
    refreshTokenExpiresAt: timestamp("refresh_token_expires_at", {
      withTimezone: true,
    }),
    scope: text("scope"),
    password: text("password"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .$onUpdate(() => /* @__PURE__ */ new Date())
      .notNull(),
  },
  (table) => [index("account_userId_idx").on(table.userId)]
)

export const verification = auth.table(
  "verification",
  {
    id: text("id").primaryKey(),
    identifier: text("identifier").notNull(),
    value: text("value").notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .$onUpdate(() => /* @__PURE__ */ new Date())
      .notNull(),
  },
  (table) => [index("verification_identifier_idx").on(table.identifier)]
)

export const userRelations = relations(user, ({ many }) => ({
  sessions: many(session),
  accounts: many(account),
}))

export const sessionRelations = relations(session, ({ one }) => ({
  user: one(user, {
    fields: [session.userId],
    references: [user.id],
  }),
}))

export const accountRelations = relations(account, ({ one }) => ({
  user: one(user, {
    fields: [account.userId],
    references: [user.id],
  }),
}))

export const users = auth.table("users", {
  id: uuid("id").defaultRandom().primaryKey(),
  email: text("email").notNull().unique(),
  name: text("name"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
})

export const auditEvents = auth.table("audit_events", {
  id: uuid("id").defaultRandom().primaryKey(),
  actor: text("actor"),
  action: text("action").notNull(),
  resource: text("resource"),
  metadata: jsonb("metadata").$type<JsonObject>(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
})

/** Tenant / workspace. */
export const organizations = auth.table(
  "organizations",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    name: text("name").notNull(),
    slug: text("slug").notNull(),
    legalName: text("legal_name"),
    website: text("website"),
    phone: text("phone"),
    taxId: text("tax_id"),
    addressLine1: text("address_line1"),
    addressLine2: text("address_line2"),
    zip: text("zip"),
    city: text("city"),
    state: text("state"),
    country: text("country"),
    /** Object storage key for the company logo. */
    logo: text("logo"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [uniqueIndex("organizations_slug_uidx").on(table.slug)]
)

/** Org-scoped role. Members point at exactly one role. */
export const roles = auth.table(
  "roles",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    key: text("key").notNull(),
    name: text("name").notNull(),
    /**
     * Bumped when this role's effective permission set changes
     * (group grants/revokes or group permission edits). Clients use it as ETag.
     */
    permissionsVersion: integer("permissions_version").notNull().default(1),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex("roles_org_key_uidx").on(table.organizationId, table.key),
    index("roles_organization_id_idx").on(table.organizationId),
  ]
)

/**
 * Named pack of permission strings (1B). Checks use the strings inside
 * `permissions`, not the group key alone.
 */
export const permissionGroups = auth.table(
  "permission_groups",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    key: text("key").notNull(),
    name: text("name").notNull(),
    description: text("description"),
    permissions: text("permissions").array().notNull().default([]),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex("permission_groups_org_key_uidx").on(
      table.organizationId,
      table.key
    ),
    index("permission_groups_organization_id_idx").on(table.organizationId),
  ]
)

export const rolePermissionGroups = auth.table(
  "role_permission_groups",
  {
    roleId: uuid("role_id")
      .notNull()
      .references(() => roles.id, { onDelete: "cascade" }),
    permissionGroupId: uuid("permission_group_id")
      .notNull()
      .references(() => permissionGroups.id, { onDelete: "cascade" }),
  },
  (table) => [
    primaryKey({ columns: [table.roleId, table.permissionGroupId] }),
  ]
)

/**
 * User membership in an org. `userId` is the auth `user.id`.
 * One role per membership.
 */
export const members = auth.table(
  "members",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    userId: text("user_id").notNull(),
    roleId: uuid("role_id")
      .notNull()
      .references(() => roles.id, { onDelete: "restrict" }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex("members_org_user_uidx").on(
      table.organizationId,
      table.userId
    ),
    index("members_user_id_idx").on(table.userId),
    index("members_role_id_idx").on(table.roleId),
  ]
)

/** Global carrier portal catalog. Seeded; product UI does not add/remove rows. */
export const carriers = auth.table(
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
 */
export const organizationCarrierCredentials = auth.table(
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
