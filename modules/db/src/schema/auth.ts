import type { JsonObject } from "@workspace/module-kit"
import { relations, sql } from "drizzle-orm"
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
} from "drizzle-orm/pg-core"

/** Identity, tenancy, RBAC, invites, audit — PostgreSQL schema `auth`. */
export const auth = pgSchema("auth")

export const user = auth.table(
  "user",
  {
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
    /** Platform-wide console privilege; not an org role. */
    isSuperAdmin: boolean("is_superadmin").default(false).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .$onUpdate(() => /* @__PURE__ */ new Date())
      .notNull(),
  },
  (table) => [
    index("user_is_superadmin_idx")
      .on(table.isSuperAdmin)
      .where(sql`${table.isSuperAdmin} = true`),
  ]
)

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
    /** Active org id (`organizations.id`); not an auth FK. */
    activeOrganizationId: text("active_organization_id"),
    /** Active membership id (`members.id`); not an auth FK. */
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
  (table) => [primaryKey({ columns: [table.roleId, table.permissionGroupId] })]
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
    uniqueIndex("members_org_user_uidx").on(table.organizationId, table.userId),
    uniqueIndex("members_user_id_uidx").on(table.userId),
    index("members_role_id_idx").on(table.roleId),
  ]
)

/** Pending org invites (email + token). */
export const invitations = auth.table(
  "invitations",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    email: text("email").notNull(),
    roleId: uuid("role_id")
      .notNull()
      .references(() => roles.id, { onDelete: "cascade" }),
    token: text("token").notNull(),
    invitedByUserId: text("invited_by_user_id").notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    acceptedAt: timestamp("accepted_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex("invitations_token_uidx").on(table.token),
    index("invitations_organization_id_idx").on(table.organizationId),
    index("invitations_email_idx").on(table.email),
  ]
)

export type AuthSchema = typeof auth
export type UserRow = typeof user.$inferSelect
export type UserInsert = typeof user.$inferInsert
export type SessionRow = typeof session.$inferSelect
export type SessionInsert = typeof session.$inferInsert
export type AccountRow = typeof account.$inferSelect
export type AccountInsert = typeof account.$inferInsert
export type VerificationRow = typeof verification.$inferSelect
export type VerificationInsert = typeof verification.$inferInsert
export type UsersRow = typeof users.$inferSelect
export type UsersInsert = typeof users.$inferInsert
export type AuditEventRow = typeof auditEvents.$inferSelect
export type AuditEventInsert = typeof auditEvents.$inferInsert
export type OrganizationRow = typeof organizations.$inferSelect
export type OrganizationInsert = typeof organizations.$inferInsert
export type RoleRow = typeof roles.$inferSelect
export type RoleInsert = typeof roles.$inferInsert
export type PermissionGroupRow = typeof permissionGroups.$inferSelect
export type PermissionGroupInsert = typeof permissionGroups.$inferInsert
export type RolePermissionGroupRow = typeof rolePermissionGroups.$inferSelect
export type RolePermissionGroupInsert = typeof rolePermissionGroups.$inferInsert
export type MemberRow = typeof members.$inferSelect
export type MemberInsert = typeof members.$inferInsert
export type InvitationRow = typeof invitations.$inferSelect
export type InvitationInsert = typeof invitations.$inferInsert
