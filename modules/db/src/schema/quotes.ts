import type { JsonObject } from "@workspace/module-kit"
import {
  boolean,
  index,
  integer,
  jsonb,
  numeric,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core"

import {
  detailsColumn,
  detailsGinIndex,
  detailsObjectCheck,
} from "./quotes-details"
import { quotes } from "./quotes-schema"

export { quotes } from "./quotes-schema"

export const quoteStatuses = [
  "needs_attention",
  "draft",
  "sourcing",
  "ready_to_send",
  "sent",
  "won",
  "loss",
  "expired",
] as const

export type QuoteStatus = (typeof quoteStatuses)[number]

export const rfqs = quotes.table(
  "rfqs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    orgId: text("org_id").notNull(),
    rfqNumber: text("rfq_number").notNull(),
    source: text("source").notNull().default("manual"),
    subject: text("subject"),
    /** Soft ref to CRM customer; quote keeps snapshots. */
    customerCompanyId: text("customer_company_id"),
    customerNameSnapshot: text("customer_name_snapshot"),
    customerEmailSnapshot: text("customer_email_snapshot"),
    currentQuoteId: uuid("current_quote_id"),
    createdByUserId: text("created_by_user_id"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex("rfqs_org_number_uidx").on(table.orgId, table.rfqNumber),
    index("rfqs_org_id_idx").on(table.orgId),
  ]
)

export const quoteRecords = quotes.table(
  "quotes",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    orgId: text("org_id").notNull(),
    rfqId: uuid("rfq_id")
      .notNull()
      .references(() => rfqs.id, { onDelete: "cascade" }),
    quoteNumber: text("quote_number").notNull(),
    /** 6-char uppercase alphanumeric share id (e.g. ZWE6FM). Unique per org. */
    shortId: text("short_id").notNull(),
    status: text("status").notNull().default("draft"),
    version: integer("version").notNull().default(1),
    displayCurrency: text("display_currency").notNull().default("USD"),
    details: detailsColumn(),
    validFrom: timestamp("valid_from", { withTimezone: true }),
    validTo: timestamp("valid_to", { withTimezone: true }),
    customerCompanyId: text("customer_company_id"),
    customerNameSnapshot: text("customer_name_snapshot"),
    customerEmailSnapshot: text("customer_email_snapshot"),
    /** Snapshot of CRM company role: customer | vendor | agent | carrier | dest_agent | origin_agent. */
    customerCompanyType: text("customer_company_type"),
    /** Freeform quote tags (Linear-style labels). */
    labels: text("labels").array().notNull().default([]),
    /** Cached rollup; recompute when version !== totalsAsOfVersion. */
    totalSellAmount: numeric("total_sell_amount", { precision: 18, scale: 4 }),
    totalBuyAmount: numeric("total_buy_amount", { precision: 18, scale: 4 }),
    totalsAsOfVersion: integer("totals_as_of_version"),
    fxAsOf: timestamp("fx_as_of", { withTimezone: true }),
    /** Exchange rates the totals were calculated with. */
    fxRates: jsonb("fx_rates"),
    /** Soft ref + name snapshot from pricing_tiers at apply time. */
    pricingTierId: text("pricing_tier_id"),
    pricingTierNameSnapshot: text("pricing_tier_name_snapshot"),
    ownerUserId: text("owner_user_id"),
    supersedesQuoteId: uuid("supersedes_quote_id"),
    outcomeReason: text("outcome_reason"),
    sentAt: timestamp("sent_at", { withTimezone: true }),
    wonAt: timestamp("won_at", { withTimezone: true }),
    lostAt: timestamp("lost_at", { withTimezone: true }),
    expiredAt: timestamp("expired_at", { withTimezone: true }),
    archivedAt: timestamp("archived_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex("quotes_org_number_uidx").on(table.orgId, table.quoteNumber),
    uniqueIndex("quotes_org_short_id_uidx").on(table.orgId, table.shortId),
    index("quotes_org_id_idx").on(table.orgId),
    index("quotes_rfq_id_idx").on(table.rfqId),
    index("quotes_status_idx").on(table.status),
    index("quotes_customer_company_type_idx").on(table.customerCompanyType),
    detailsObjectCheck("quotes_details_object_chk", table.details),
    detailsGinIndex("quotes_details_gin_idx", table.details),
  ]
)

/**
 * Commercial money spine. Packs attach product meaning in `details`.
 * Do not rely on live rate-sheet FKs for totals.
 */
export const chargeLines = quotes.table(
  "charge_lines",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    quoteId: uuid("quote_id")
      .notNull()
      .references(() => quoteRecords.id, { onDelete: "cascade" }),
    sortOrder: integer("sort_order").notNull().default(0),
    code: text("code"),
    name: text("name").notNull(),
    kind: text("kind").notNull().default("surcharge"),
    currency: text("currency").notNull().default("USD"),
    buyAmount: numeric("buy_amount", { precision: 18, scale: 4 }),
    sellAmount: numeric("sell_amount", { precision: 18, scale: 4 }),
    includedInTotal: boolean("included_in_total").notNull().default(true),
    /** Margin dial: percent | amount | null when sell is manual. */
    marginMode: text("margin_mode"),
    marginValue: numeric("margin_value", { precision: 18, scale: 4 }),
    /** tier | user | manual */
    marginSource: text("margin_source"),
    pricingTierId: text("pricing_tier_id"),
    /** Soft ref to library / sheet surcharge; never required for integrity. */
    sourceChargeId: text("source_charge_id"),
    details: detailsColumn(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("charge_lines_quote_id_idx").on(table.quoteId),
    detailsObjectCheck("charge_lines_details_object_chk", table.details),
    detailsGinIndex("charge_lines_details_gin_idx", table.details),
  ]
)

/**
 * Org-scoped pricing tiers. Apply writes sell/margin onto charge_lines;
 * live tier rows are not required for historical quote integrity.
 */
export const pricingTiers = quotes.table(
  "pricing_tiers",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    orgId: text("org_id").notNull(),
    name: text("name").notNull(),
    isGlobalDefault: boolean("is_global_default").notNull().default(false),
    /** percentage | amount */
    marginMode: text("margin_mode").notNull().default("percentage"),
    /** Seed dial value (e.g. 10 for 10%, or flat profit amount). */
    marginValue: numeric("margin_value", { precision: 18, scale: 4 })
      .notNull()
      .default("10"),
    minMarginPct: numeric("min_margin_pct", { precision: 18, scale: 4 }),
    maxMarginPct: numeric("max_margin_pct", { precision: 18, scale: 4 }),
    currency: text("currency").notNull().default("USD"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("pricing_tiers_org_id_idx").on(table.orgId),
    uniqueIndex("pricing_tiers_org_name_uidx").on(table.orgId, table.name),
  ]
)

export const quoteSends = quotes.table(
  "quote_sends",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    quoteId: uuid("quote_id")
      .notNull()
      .references(() => quoteRecords.id, { onDelete: "cascade" }),
    quoteVersion: integer("quote_version").notNull(),
    sentAt: timestamp("sent_at", { withTimezone: true }).defaultNow().notNull(),
    actorUserId: text("actor_user_id"),
    displayCurrency: text("display_currency").notNull(),
    totalSellAmount: numeric("total_sell_amount", { precision: 18, scale: 4 }),
    totalBuyAmount: numeric("total_buy_amount", { precision: 18, scale: 4 }),
    pdfStorageKey: text("pdf_storage_key"),
    xlsxStorageKey: text("xlsx_storage_key"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [index("quote_sends_quote_id_idx").on(table.quoteId)]
)

export const orgCounters = quotes.table("org_counters", {
  orgId: text("org_id").primaryKey(),
  nextRfqSeq: integer("next_rfq_seq").notNull().default(1),
  nextQuoteSeq: integer("next_quote_seq").notNull().default(1),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
})

/** Thin audit spine for quote lifecycle (send, revise, outcome, pricing, booking). */
export const quoteEvents = quotes.table(
  "quote_events",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    orgId: text("org_id").notNull(),
    quoteId: uuid("quote_id")
      .notNull()
      .references(() => quoteRecords.id, { onDelete: "cascade" }),
    type: text("type").notNull(),
    actorUserId: text("actor_user_id"),
    payload: jsonb("payload").$type<JsonObject>(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("quote_events_quote_id_idx").on(table.quoteId),
    index("quote_events_org_id_idx").on(table.orgId),
    index("quote_events_created_at_idx").on(table.createdAt),
  ]
)

export type QuotesSchema = typeof quotes
export type RfqRow = typeof rfqs.$inferSelect
export type RfqInsert = typeof rfqs.$inferInsert
export type QuoteRecordRow = typeof quoteRecords.$inferSelect
export type QuoteRecordInsert = typeof quoteRecords.$inferInsert
export type ChargeLineRow = typeof chargeLines.$inferSelect
export type ChargeLineInsert = typeof chargeLines.$inferInsert
export type PricingTierRow = typeof pricingTiers.$inferSelect
export type PricingTierInsert = typeof pricingTiers.$inferInsert
export type QuoteSendRow = typeof quoteSends.$inferSelect
export type QuoteSendInsert = typeof quoteSends.$inferInsert
export type OrgCounterRow = typeof orgCounters.$inferSelect
export type OrgCounterInsert = typeof orgCounters.$inferInsert
export type QuoteEventRow = typeof quoteEvents.$inferSelect
export type QuoteEventInsert = typeof quoteEvents.$inferInsert
