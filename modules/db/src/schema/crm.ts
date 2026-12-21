import {
  boolean,
  index,
  numeric,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core"

import { crm } from "./crm-schema"
import {
  detailsColumn,
  detailsGinIndex,
  detailsObjectCheck,
} from "./quotes-details"

export { crm } from "./crm-schema"

function timestamps() {
  return {
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  }
}

/** Company directory. Packs own roles and industry fields in `details`. */
export const crmAccounts = crm.table(
  "accounts",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    orgId: text("org_id").notNull(),
    packId: text("pack_id").notNull(),
    name: text("name").notNull(),
    status: text("status").notNull().default("active"),
    isActive: boolean("is_active").notNull().default(true),
    details: detailsColumn(),
    ...timestamps(),
  },
  (table) => [
    index("crm_accounts_org_id_idx").on(table.orgId),
    index("crm_accounts_org_status_idx").on(table.orgId, table.status),
    index("crm_accounts_org_active_idx").on(table.orgId, table.isActive),
    index("crm_accounts_pack_id_idx").on(table.packId),
    detailsObjectCheck("crm_accounts_details_object_chk", table.details),
    detailsGinIndex("crm_accounts_details_gin_idx", table.details),
  ]
)

export const crmContacts = crm.table(
  "contacts",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    orgId: text("org_id").notNull(),
    packId: text("pack_id").notNull(),
    accountId: uuid("account_id").references(() => crmAccounts.id, {
      onDelete: "set null",
    }),
    name: text("name").notNull(),
    email: text("email"),
    phone: text("phone"),
    status: text("status").notNull().default("active"),
    isActive: boolean("is_active").notNull().default(true),
    details: detailsColumn(),
    ...timestamps(),
  },
  (table) => [
    index("crm_contacts_org_id_idx").on(table.orgId),
    index("crm_contacts_account_id_idx").on(table.accountId),
    index("crm_contacts_org_active_idx").on(table.orgId, table.isActive),
    detailsObjectCheck("crm_contacts_details_object_chk", table.details),
    detailsGinIndex("crm_contacts_details_gin_idx", table.details),
  ]
)

export const crmLeads = crm.table(
  "leads",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    orgId: text("org_id").notNull(),
    packId: text("pack_id").notNull(),
    name: text("name").notNull(),
    companyName: text("company_name"),
    email: text("email"),
    phone: text("phone"),
    status: text("status").notNull().default("new"),
    isActive: boolean("is_active").notNull().default(true),
    convertedAccountId: uuid("converted_account_id").references(
      () => crmAccounts.id,
      { onDelete: "set null" }
    ),
    convertedContactId: uuid("converted_contact_id").references(
      () => crmContacts.id,
      { onDelete: "set null" }
    ),
    convertedOpportunityId: uuid("converted_opportunity_id"),
    details: detailsColumn(),
    ...timestamps(),
  },
  (table) => [
    index("crm_leads_org_id_idx").on(table.orgId),
    index("crm_leads_org_status_idx").on(table.orgId, table.status),
    index("crm_leads_org_active_idx").on(table.orgId, table.isActive),
    detailsObjectCheck("crm_leads_details_object_chk", table.details),
    detailsGinIndex("crm_leads_details_gin_idx", table.details),
  ]
)

export const crmOpportunities = crm.table(
  "opportunities",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    orgId: text("org_id").notNull(),
    packId: text("pack_id").notNull(),
    accountId: uuid("account_id").references(() => crmAccounts.id, {
      onDelete: "set null",
    }),
    contactId: uuid("contact_id").references(() => crmContacts.id, {
      onDelete: "set null",
    }),
    name: text("name").notNull(),
    stage: text("stage").notNull().default("prospecting"),
    amount: numeric("amount", { precision: 14, scale: 2 }),
    currency: text("currency").notNull().default("USD"),
    quoteId: uuid("quote_id"),
    status: text("status").notNull().default("open"),
    isActive: boolean("is_active").notNull().default(true),
    details: detailsColumn(),
    ...timestamps(),
  },
  (table) => [
    index("crm_opportunities_org_id_idx").on(table.orgId),
    index("crm_opportunities_account_id_idx").on(table.accountId),
    index("crm_opportunities_quote_id_idx").on(table.quoteId),
    index("crm_opportunities_org_stage_idx").on(table.orgId, table.stage),
    index("crm_opportunities_org_active_idx").on(table.orgId, table.isActive),
    detailsObjectCheck("crm_opportunities_details_object_chk", table.details),
    detailsGinIndex("crm_opportunities_details_gin_idx", table.details),
  ]
)

export const crmActivities = crm.table(
  "activities",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    orgId: text("org_id").notNull(),
    packId: text("pack_id").notNull(),
    kind: text("kind").notNull().default("note"),
    subject: text("subject").notNull(),
    body: text("body"),
    parentKind: text("parent_kind").notNull(),
    parentId: uuid("parent_id").notNull(),
    dueAt: timestamp("due_at", { withTimezone: true }),
    completedAt: timestamp("completed_at", { withTimezone: true }),
    status: text("status").notNull().default("open"),
    isActive: boolean("is_active").notNull().default(true),
    details: detailsColumn(),
    ...timestamps(),
  },
  (table) => [
    index("crm_activities_org_id_idx").on(table.orgId),
    index("crm_activities_parent_idx").on(
      table.orgId,
      table.parentKind,
      table.parentId
    ),
    index("crm_activities_org_active_idx").on(table.orgId, table.isActive),
    detailsObjectCheck("crm_activities_details_object_chk", table.details),
    detailsGinIndex("crm_activities_details_gin_idx", table.details),
  ]
)

export const crmCases = crm.table(
  "cases",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    orgId: text("org_id").notNull(),
    packId: text("pack_id").notNull(),
    accountId: uuid("account_id").references(() => crmAccounts.id, {
      onDelete: "set null",
    }),
    contactId: uuid("contact_id").references(() => crmContacts.id, {
      onDelete: "set null",
    }),
    subject: text("subject").notNull(),
    status: text("status").notNull().default("new"),
    isActive: boolean("is_active").notNull().default(true),
    details: detailsColumn(),
    ...timestamps(),
  },
  (table) => [
    index("crm_cases_org_id_idx").on(table.orgId),
    index("crm_cases_account_id_idx").on(table.accountId),
    index("crm_cases_org_status_idx").on(table.orgId, table.status),
    index("crm_cases_org_active_idx").on(table.orgId, table.isActive),
    detailsObjectCheck("crm_cases_details_object_chk", table.details),
    detailsGinIndex("crm_cases_details_gin_idx", table.details),
  ]
)

export const crmCampaigns = crm.table(
  "campaigns",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    orgId: text("org_id").notNull(),
    packId: text("pack_id").notNull(),
    name: text("name").notNull(),
    status: text("status").notNull().default("planned"),
    isActive: boolean("is_active").notNull().default(true),
    details: detailsColumn(),
    ...timestamps(),
  },
  (table) => [
    index("crm_campaigns_org_id_idx").on(table.orgId),
    index("crm_campaigns_org_status_idx").on(table.orgId, table.status),
    index("crm_campaigns_org_active_idx").on(table.orgId, table.isActive),
    detailsObjectCheck("crm_campaigns_details_object_chk", table.details),
    detailsGinIndex("crm_campaigns_details_gin_idx", table.details),
  ]
)

export const crmCampaignMembers = crm.table(
  "campaign_members",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    orgId: text("org_id").notNull(),
    campaignId: uuid("campaign_id")
      .notNull()
      .references(() => crmCampaigns.id, { onDelete: "cascade" }),
    memberKind: text("member_kind").notNull(),
    memberId: uuid("member_id").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("crm_campaign_members_campaign_idx").on(table.campaignId),
    uniqueIndex("crm_campaign_members_uidx").on(
      table.campaignId,
      table.memberKind,
      table.memberId
    ),
  ]
)

export const crmRateRequests = crm.table(
  "rate_requests",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    orgId: text("org_id").notNull(),
    packId: text("pack_id").notNull(),
    accountId: uuid("account_id").references(() => crmAccounts.id, {
      onDelete: "set null",
    }),
    quoteId: uuid("quote_id"),
    name: text("name").notNull(),
    status: text("status").notNull().default("draft"),
    isActive: boolean("is_active").notNull().default(true),
    details: detailsColumn(),
    ...timestamps(),
  },
  (table) => [
    index("crm_rate_requests_org_id_idx").on(table.orgId),
    index("crm_rate_requests_account_id_idx").on(table.accountId),
    index("crm_rate_requests_quote_id_idx").on(table.quoteId),
    index("crm_rate_requests_org_status_idx").on(table.orgId, table.status),
    index("crm_rate_requests_org_active_idx").on(table.orgId, table.isActive),
    detailsObjectCheck("crm_rate_requests_details_object_chk", table.details),
    detailsGinIndex("crm_rate_requests_details_gin_idx", table.details),
  ]
)

export type CrmAccountRow = typeof crmAccounts.$inferSelect
export type CrmAccountInsert = typeof crmAccounts.$inferInsert
export type CrmContactRow = typeof crmContacts.$inferSelect
export type CrmContactInsert = typeof crmContacts.$inferInsert
export type CrmLeadRow = typeof crmLeads.$inferSelect
export type CrmLeadInsert = typeof crmLeads.$inferInsert
export type CrmOpportunityRow = typeof crmOpportunities.$inferSelect
export type CrmOpportunityInsert = typeof crmOpportunities.$inferInsert
export type CrmActivityRow = typeof crmActivities.$inferSelect
export type CrmActivityInsert = typeof crmActivities.$inferInsert
export type CrmCaseRow = typeof crmCases.$inferSelect
export type CrmCaseInsert = typeof crmCases.$inferInsert
export type CrmCampaignRow = typeof crmCampaigns.$inferSelect
export type CrmCampaignInsert = typeof crmCampaigns.$inferInsert
export type CrmCampaignMemberRow = typeof crmCampaignMembers.$inferSelect
export type CrmCampaignMemberInsert = typeof crmCampaignMembers.$inferInsert
export type CrmRateRequestRow = typeof crmRateRequests.$inferSelect
export type CrmRateRequestInsert = typeof crmRateRequests.$inferInsert
