import type { JsonObject } from "@workspace/module-kit"
import {
  boolean,
  index,
  integer,
  jsonb,
  numeric,
  pgSchema,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core"

/** Quote document SoT — PostgreSQL schema `quotes`. */
export const quotes = pgSchema("quotes")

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
    incoterm: text("incoterm"),
    commodity: text("commodity"),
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
  ]
)

export const lanes = quotes.table(
  "lanes",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    quoteId: uuid("quote_id")
      .notNull()
      .references(() => quoteRecords.id, { onDelete: "cascade" }),
    sortOrder: integer("sort_order").notNull().default(0),
    primaryServiceType: text("primary_service_type"),
    originName: text("origin_name"),
    originCode: text("origin_code"),
    originCountry: text("origin_country"),
    originViaName: text("origin_via_name"),
    originViaCode: text("origin_via_code"),
    originViaCountry: text("origin_via_country"),
    destinationName: text("destination_name"),
    destinationCode: text("destination_code"),
    destinationCountry: text("destination_country"),
    destinationViaName: text("destination_via_name"),
    destinationViaCode: text("destination_via_code"),
    destinationViaCountry: text("destination_via_country"),
    totalSellAmount: numeric("total_sell_amount", { precision: 18, scale: 4 }),
    totalBuyAmount: numeric("total_buy_amount", { precision: 18, scale: 4 }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [index("lanes_quote_id_idx").on(table.quoteId)]
)

export const legs = quotes.table(
  "legs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    laneId: uuid("lane_id")
      .notNull()
      .references(() => lanes.id, { onDelete: "cascade" }),
    sortOrder: integer("sort_order").notNull().default(0),
    serviceType: text("service_type"),
    inScope: boolean("in_scope").notNull().default(true),
    scopeReason: text("scope_reason"),
    originName: text("origin_name"),
    originCode: text("origin_code"),
    originCountry: text("origin_country"),
    destinationName: text("destination_name"),
    destinationCode: text("destination_code"),
    destinationCountry: text("destination_country"),
    carrierNameSnapshot: text("carrier_name_snapshot"),
    vendorNameSnapshot: text("vendor_name_snapshot"),
    vendorCompanyId: text("vendor_company_id"),
    /** Soft ref into rate-management inventory. */
    sourceRateId: text("source_rate_id"),
    transitDaysMin: integer("transit_days_min"),
    transitDaysMax: integer("transit_days_max"),
    /** Desk label for this priced alternative, e.g. MSC or Manual. */
    rateOptionLabel: text("rate_option_label"),
    /** contract | spot | manual */
    rateOptionKind: text("rate_option_kind"),
    isRateAlternative: boolean("is_rate_alternative").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [index("legs_lane_id_idx").on(table.laneId)]
)

/** FCL-specific fields for a leg — not a JSON blob. */
export const legFcl = quotes.table("leg_fcl", {
  legId: uuid("leg_id")
    .primaryKey()
    .references(() => legs.id, { onDelete: "cascade" }),
  containerType: text("container_type"),
  containerQty: integer("container_qty"),
  freeDays: integer("free_days"),
  demurrageNotes: text("demurrage_notes"),
})

/** Air-specific fields for a leg. */
export const legAir = quotes.table("leg_air", {
  legId: uuid("leg_id")
    .primaryKey()
    .references(() => legs.id, { onDelete: "cascade" }),
  airlineCode: text("airline_code"),
  flightNumber: text("flight_number"),
  chargeableWeightKg: numeric("chargeable_weight_kg", {
    precision: 18,
    scale: 4,
  }),
  volumeWeightKg: numeric("volume_weight_kg", { precision: 18, scale: 4 }),
  uldType: text("uld_type"),
})

/** Cartage / trucking-specific fields for a leg. */
export const legCartage = quotes.table("leg_cartage", {
  legId: uuid("leg_id")
    .primaryKey()
    .references(() => legs.id, { onDelete: "cascade" }),
  vehicleType: text("vehicle_type"),
  waitingHours: numeric("waiting_hours", { precision: 18, scale: 4 }),
  distanceKm: numeric("distance_km", { precision: 18, scale: 4 }),
  pickupWindow: text("pickup_window"),
})

export const cargos = quotes.table(
  "cargos",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    laneId: uuid("lane_id")
      .notNull()
      .references(() => lanes.id, { onDelete: "cascade" }),
    cargoType: text("cargo_type"),
    containerType: text("container_type"),
    pieces: integer("pieces"),
    weightKg: numeric("weight_kg", { precision: 18, scale: 4 }),
    volumeCbm: numeric("volume_cbm", { precision: 18, scale: 4 }),
    chargeableWeightKg: numeric("chargeable_weight_kg", {
      precision: 18,
      scale: 4,
    }),
    isHazmat: boolean("is_hazmat").notNull().default(false),
    notes: text("notes"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [index("cargos_lane_id_idx").on(table.laneId)]
)

/**
 * Commercial money spine. Freight + surcharges live here as snapshotted lines.
 * Do not rely on live rate-sheet FKs for totals.
 */
export const chargeLines = quotes.table(
  "charge_lines",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    quoteId: uuid("quote_id")
      .notNull()
      .references(() => quoteRecords.id, { onDelete: "cascade" }),
    legId: uuid("leg_id").references(() => legs.id, { onDelete: "cascade" }),
    sortOrder: integer("sort_order").notNull().default(0),
    code: text("code"),
    name: text("name").notNull(),
    kind: text("kind").notNull().default("surcharge"),
    currency: text("currency").notNull().default("USD"),
    buyAmount: numeric("buy_amount", { precision: 18, scale: 4 }),
    sellAmount: numeric("sell_amount", { precision: 18, scale: 4 }),
    quantity: numeric("quantity", { precision: 18, scale: 4 }),
    unit: text("unit"),
    calcMethod: text("calc_method").notNull().default("flat"),
    isBaseFreight: boolean("is_base_freight").notNull().default(false),
    includedInTotal: boolean("included_in_total").notNull().default(true),
    /** Margin dial: percent | amount | null when sell is manual. */
    marginMode: text("margin_mode"),
    marginValue: numeric("margin_value", { precision: 18, scale: 4 }),
    /** tier | user | manual */
    marginSource: text("margin_source"),
    pricingTierId: text("pricing_tier_id"),
    /** Soft ref to library / sheet surcharge; never required for integrity. */
    sourceChargeId: text("source_charge_id"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("charge_lines_quote_id_idx").on(table.quoteId),
    index("charge_lines_leg_id_idx").on(table.legId),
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

/**
 * Legacy quote history table. New quote revisions are stored in
 * `audit.entity_history` so any entity can be rebuilt the same way.
 */
export const quoteHistory = quotes.table(
  "quote_history",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    orgId: text("org_id").notNull(),
    quoteId: uuid("quote_id")
      .notNull()
      .references(() => quoteRecords.id, { onDelete: "cascade" }),
    type: text("type").notNull(),
    actorUserId: text("actor_user_id"),
    payload: jsonb("payload").$type<JsonObject>(),
    /** Reverse diff from the document after this action to the document before it. */
    diff: jsonb("diff").$type<JsonObject>(),
    /** Legacy full QuoteDetail JSON; unused for new rows. */
    snapshot: jsonb("snapshot").$type<JsonObject>(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("quote_history_quote_id_idx").on(table.quoteId),
    index("quote_history_org_id_idx").on(table.orgId),
    index("quote_history_created_at_idx").on(table.createdAt),
  ]
)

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

/**
 * Booking intent keyed to a sent quote (and optionally a quote_send).
 * Channel is carrier_api | marketplace | manual.
 */
export const bookingRequests = quotes.table(
  "booking_requests",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    orgId: text("org_id").notNull(),
    quoteId: uuid("quote_id")
      .notNull()
      .references(() => quoteRecords.id, { onDelete: "cascade" }),
    quoteSendId: uuid("quote_send_id").references(() => quoteSends.id, {
      onDelete: "set null",
    }),
    channel: text("channel").notNull().default("manual"),
    status: text("status").notNull().default("draft"),
    notes: text("notes"),
    providerPayload: jsonb("provider_payload").$type<JsonObject>(),
    createdByUserId: text("created_by_user_id"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("booking_requests_quote_id_idx").on(table.quoteId),
    index("booking_requests_org_id_idx").on(table.orgId),
  ]
)

export const bookingRequestLines = quotes.table(
  "booking_request_lines",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    bookingRequestId: uuid("booking_request_id")
      .notNull()
      .references(() => bookingRequests.id, { onDelete: "cascade" }),
    chargeLineId: uuid("charge_line_id").references(() => chargeLines.id, {
      onDelete: "set null",
    }),
    nameSnapshot: text("name_snapshot"),
    sellAmountSnapshot: numeric("sell_amount_snapshot", {
      precision: 18,
      scale: 4,
    }),
    currencySnapshot: text("currency_snapshot"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("booking_request_lines_booking_id_idx").on(table.bookingRequestId),
  ]
)

export type QuotesSchema = typeof quotes
export type RfqRow = typeof rfqs.$inferSelect
export type RfqInsert = typeof rfqs.$inferInsert
export type QuoteRecordRow = typeof quoteRecords.$inferSelect
export type QuoteRecordInsert = typeof quoteRecords.$inferInsert
export type LaneRow = typeof lanes.$inferSelect
export type LaneInsert = typeof lanes.$inferInsert
export type LegRow = typeof legs.$inferSelect
export type LegInsert = typeof legs.$inferInsert
export type LegFclRow = typeof legFcl.$inferSelect
export type LegFclInsert = typeof legFcl.$inferInsert
export type LegAirRow = typeof legAir.$inferSelect
export type LegAirInsert = typeof legAir.$inferInsert
export type LegCartageRow = typeof legCartage.$inferSelect
export type LegCartageInsert = typeof legCartage.$inferInsert
export type CargoRow = typeof cargos.$inferSelect
export type CargoInsert = typeof cargos.$inferInsert
export type ChargeLineRow = typeof chargeLines.$inferSelect
export type ChargeLineInsert = typeof chargeLines.$inferInsert
export type PricingTierRow = typeof pricingTiers.$inferSelect
export type PricingTierInsert = typeof pricingTiers.$inferInsert
export type QuoteSendRow = typeof quoteSends.$inferSelect
export type QuoteSendInsert = typeof quoteSends.$inferInsert
export type OrgCounterRow = typeof orgCounters.$inferSelect
export type OrgCounterInsert = typeof orgCounters.$inferInsert
export type QuoteHistoryRow = typeof quoteHistory.$inferSelect
export type QuoteHistoryInsert = typeof quoteHistory.$inferInsert
export type QuoteEventRow = typeof quoteEvents.$inferSelect
export type QuoteEventInsert = typeof quoteEvents.$inferInsert
export type BookingRequestRow = typeof bookingRequests.$inferSelect
export type BookingRequestInsert = typeof bookingRequests.$inferInsert
export type BookingRequestLineRow = typeof bookingRequestLines.$inferSelect
export type BookingRequestLineInsert = typeof bookingRequestLines.$inferInsert
