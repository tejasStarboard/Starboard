import type { JsonObject } from "@workspace/module-kit"
import { relations, sql } from "drizzle-orm"
import {
  boolean,
  check,
  doublePrecision,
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

import { organizations } from "./auth"

function detailsColumn() {
  return jsonb("details")
    .$type<JsonObject>()
    .notNull()
    .default(sql`'{}'::jsonb`)
}

/** Trade/transport locations, places, aliases, network, and trucking areas. */
export const geodata = pgSchema("geodata")

export const locationKinds = [
  "seaport",
  "airport",
  "rail",
  "road",
  "inland_water",
  "multimodal",
  "other",
] as const
export type LocationKind = (typeof locationKinds)[number]

export const placeRoles = [
  "main",
  "terminal",
  "rail_ramp",
  "depot",
  "airport",
  "satellite",
] as const
export type PlaceRole = (typeof placeRoles)[number]

export const placeKinds = ["port_city", "inland_city", "metro"] as const
export type PlaceKind = (typeof placeKinds)[number]

export const countries = geodata.table("countries", {
  code: text("code").primaryKey(),
  name: text("name").notNull(),
})

export const subdivisions = geodata.table(
  "subdivisions",
  {
    code: text("code").primaryKey(),
    countryCode: text("country_code")
      .notNull()
      .references(() => countries.code, { onDelete: "restrict" }),
    name: text("name").notNull(),
    type: text("type"),
  },
  (table) => [index("geodata_subdivisions_country_idx").on(table.countryCode)]
)

/**
 * Canonical coded terminal / transport point.
 * `placeId` is a soft link (no FK) to avoid a circular FK with places.main_location_id.
 */
export const locations = geodata.table(
  "locations",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    code: text("code").notNull(),
    iataCode: text("iata_code"),
    kinds: text("kinds")
      .array()
      .notNull()
      .default(sql`'{}'::text[]`),
    name: text("name").notNull(),
    nameAscii: text("name_ascii").notNull(),
    displayName: text("display_name"),
    city: text("city"),
    countryCode: text("country_code")
      .notNull()
      .references(() => countries.code, { onDelete: "restrict" }),
    countryName: text("country_name").notNull(),
    subdivision: text("subdivision"),
    lat: doublePrecision("lat"),
    lng: doublePrecision("lng"),
    placeId: uuid("place_id"),
    isActive: boolean("is_active").notNull().default(true),
    details: detailsColumn(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex("geodata_locations_code_uidx").on(table.code),
    uniqueIndex("geodata_locations_iata_uidx").on(table.iataCode),
    index("geodata_locations_country_name_idx").on(
      table.countryCode,
      table.nameAscii
    ),
    index("geodata_locations_city_idx").on(table.city),
    index("geodata_locations_place_id_idx").on(table.placeId),
    index("geodata_locations_active_idx").on(table.isActive),
    index("geodata_locations_details_gin_idx").using(
      "gin",
      sql`${table.details} jsonb_path_ops`
    ),
    check(
      "geodata_locations_details_object_chk",
      sql`jsonb_typeof(${table.details}) = 'object'`
    ),
  ]
)

export const places = geodata.table(
  "places",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    name: text("name").notNull(),
    countryCode: text("country_code")
      .notNull()
      .references(() => countries.code, { onDelete: "restrict" }),
    subdivision: text("subdivision"),
    lat: doublePrecision("lat"),
    lng: doublePrecision("lng"),
    mainLocationId: uuid("main_location_id")
      .notNull()
      .references(() => locations.id, { onDelete: "restrict" }),
    details: detailsColumn(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex("geodata_places_main_location_uidx").on(table.mainLocationId),
    index("geodata_places_country_name_idx").on(table.countryCode, table.name),
    index("geodata_places_details_gin_idx").using(
      "gin",
      sql`${table.details} jsonb_path_ops`
    ),
    check(
      "geodata_places_details_object_chk",
      sql`jsonb_typeof(${table.details}) = 'object'`
    ),
  ]
)

export const aliases = geodata.table(
  "aliases",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    normalized: text("normalized").notNull(),
    alias: text("alias").notNull(),
    locationId: uuid("location_id")
      .notNull()
      .references(() => locations.id, { onDelete: "cascade" }),
    countryCode: text("country_code"),
    source: text("source").notNull(),
    weight: integer("weight").notNull().default(1),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex("geodata_aliases_norm_country_loc_uidx").on(
      table.normalized,
      table.countryCode,
      table.locationId
    ),
    index("geodata_aliases_normalized_idx").on(table.normalized),
    index("geodata_aliases_location_id_idx").on(table.locationId),
  ]
)

/** Official UNECE snapshot for audit — pickers read `locations`, not this. */
export const registrySnapshot = geodata.table(
  "registry_snapshot",
  {
    code: text("code").primaryKey(),
    countryCode: text("country_code").notNull(),
    name: text("name").notNull(),
    nameAscii: text("name_ascii"),
    subdivision: text("subdivision"),
    status: text("status"),
    functionRaw: text("function_raw"),
    isPort: boolean("is_port").notNull().default(false),
    isRail: boolean("is_rail").notNull().default(false),
    isRoad: boolean("is_road").notNull().default(false),
    isAir: boolean("is_air").notNull().default(false),
    isMultimodal: boolean("is_multimodal").notNull().default(false),
    isInlandWater: boolean("is_inland_water").notNull().default(false),
    iata: text("iata"),
    lat: doublePrecision("lat"),
    lng: doublePrecision("lng"),
    release: text("release").notNull(),
    remarks: text("remarks"),
  },
  (table) => [
    index("geodata_registry_snapshot_country_name_idx").on(
      table.countryCode,
      table.nameAscii
    ),
  ]
)

export const learnedMappings = geodata.table(
  "learned_mappings",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    vendorKey: text("vendor_key"),
    carrierKey: text("carrier_key"),
    printedText: text("printed_text").notNull(),
    normalizedText: text("normalized_text").notNull(),
    countryHint: text("country_hint"),
    locationId: uuid("location_id")
      .notNull()
      .references(() => locations.id, { onDelete: "cascade" }),
    confidence: numeric("confidence", { precision: 5, scale: 4 }),
    hitCount: integer("hit_count").notNull().default(1),
    lastUsedAt: timestamp("last_used_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    sourceRunId: text("source_run_id"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("geodata_learned_mappings_org_norm_idx").on(
      table.organizationId,
      table.normalizedText
    ),
    index("geodata_learned_mappings_location_id_idx").on(table.locationId),
  ]
)

export const auditRuns = geodata.table("audit_runs", {
  id: uuid("id").defaultRandom().primaryKey(),
  startedAt: timestamp("started_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
  finishedAt: timestamp("finished_at", { withTimezone: true }),
  release: text("release"),
  status: text("status").notNull().default("running"),
  summary: text("summary"),
})

export const auditFindings = geodata.table(
  "audit_findings",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    runId: uuid("run_id")
      .notNull()
      .references(() => auditRuns.id, { onDelete: "cascade" }),
    code: text("code"),
    kind: text("kind").notNull(),
    severity: text("severity").notNull().default("info"),
    message: text("message").notNull(),
    details: text("details"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [index("geodata_audit_findings_run_id_idx").on(table.runId)]
)

export const reviewEvents = geodata.table(
  "review_events",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    locationId: uuid("location_id").references(() => locations.id, {
      onDelete: "set null",
    }),
    placeId: uuid("place_id"),
    actorUserId: text("actor_user_id"),
    action: text("action").notNull(),
    note: text("note"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("geodata_review_events_location_id_idx").on(table.locationId),
  ]
)

export const carrierPoints = geodata.table(
  "carrier_points",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    carrierSlug: text("carrier_slug").notNull(),
    locationId: uuid("location_id")
      .notNull()
      .references(() => locations.id, { onDelete: "cascade" }),
    role: text("role").notNull(),
    source: text("source"),
    asOf: timestamp("as_of", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex("geodata_carrier_points_carrier_loc_uidx").on(
      table.carrierSlug,
      table.locationId
    ),
    index("geodata_carrier_points_location_id_idx").on(table.locationId),
  ]
)

export const clusters = geodata.table("clusters", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: text("name").notNull(),
  kind: text("kind"),
  anchorLocationId: uuid("anchor_location_id")
    .notNull()
    .references(() => locations.id, { onDelete: "restrict" }),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
})

export const clusterMembers = geodata.table(
  "cluster_members",
  {
    clusterId: uuid("cluster_id")
      .notNull()
      .references(() => clusters.id, { onDelete: "cascade" }),
    locationId: uuid("location_id")
      .notNull()
      .references(() => locations.id, { onDelete: "cascade" }),
    isAnchor: boolean("is_anchor").notNull().default(false),
  },
  (table) => [
    uniqueIndex("geodata_cluster_members_uidx").on(
      table.clusterId,
      table.locationId
    ),
  ]
)

export const airGatewayAffinity = geodata.table(
  "air_gateway_affinity",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    locationId: uuid("location_id")
      .notNull()
      .references(() => locations.id, { onDelete: "cascade" }),
    iataCode: text("iata_code"),
    weight: numeric("weight", { precision: 12, scale: 6 })
      .notNull()
      .default("0"),
    sentCount: integer("sent_count").notNull().default(0),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex("geodata_air_gateway_affinity_org_loc_uidx").on(
      table.organizationId,
      table.locationId
    ),
  ]
)

export const boundaries = geodata.table(
  "boundaries",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    countryCode: text("country_code").notNull(),
    kind: text("kind").notNull(),
    key: text("key").notNull(),
    name: text("name").notNull(),
    /** GeoJSON polygon/multipolygon as text until PostGIS is enabled. */
    geomGeojson: text("geom_geojson"),
    source: text("source").notNull(),
    sourceId: text("source_id"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex("geodata_boundaries_country_kind_key_uidx").on(
      table.countryCode,
      table.kind,
      table.key
    ),
  ]
)

export const areaPoints = geodata.table(
  "area_points",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    countryCode: text("country_code").notNull(),
    source: text("source").notNull(),
    sourceId: text("source_id").notNull(),
    name: text("name").notNull(),
    kind: text("kind"),
    lat: doublePrecision("lat").notNull(),
    lng: doublePrecision("lng").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex("geodata_area_points_source_uidx").on(
      table.countryCode,
      table.source,
      table.sourceId
    ),
    index("geodata_area_points_name_idx").on(table.countryCode, table.name),
  ]
)

export const locationsRelations = relations(locations, ({ many }) => ({
  aliases: many(aliases),
  carrierPoints: many(carrierPoints),
}))

export const placesRelations = relations(places, ({ one }) => ({
  mainLocation: one(locations, {
    fields: [places.mainLocationId],
    references: [locations.id],
  }),
}))

export const aliasesRelations = relations(aliases, ({ one }) => ({
  location: one(locations, {
    fields: [aliases.locationId],
    references: [locations.id],
  }),
}))

export type GeodataSchema = typeof geodata
export type CountryRow = typeof countries.$inferSelect
export type CountryInsert = typeof countries.$inferInsert
export type SubdivisionRow = typeof subdivisions.$inferSelect
export type SubdivisionInsert = typeof subdivisions.$inferInsert
export type LocationRow = typeof locations.$inferSelect
export type LocationInsert = typeof locations.$inferInsert
export type PlaceRow = typeof places.$inferSelect
export type PlaceInsert = typeof places.$inferInsert
export type AliasRow = typeof aliases.$inferSelect
export type AliasInsert = typeof aliases.$inferInsert
export type RegistrySnapshotRow = typeof registrySnapshot.$inferSelect
export type RegistrySnapshotInsert = typeof registrySnapshot.$inferInsert
export type LearnedMappingRow = typeof learnedMappings.$inferSelect
export type LearnedMappingInsert = typeof learnedMappings.$inferInsert
export type GeodataAuditRunRow = typeof auditRuns.$inferSelect
export type GeodataAuditRunInsert = typeof auditRuns.$inferInsert
export type GeodataAuditFindingRow = typeof auditFindings.$inferSelect
export type GeodataAuditFindingInsert = typeof auditFindings.$inferInsert
export type ReviewEventRow = typeof reviewEvents.$inferSelect
export type ReviewEventInsert = typeof reviewEvents.$inferInsert
export type CarrierPointRow = typeof carrierPoints.$inferSelect
export type CarrierPointInsert = typeof carrierPoints.$inferInsert
export type ClusterRow = typeof clusters.$inferSelect
export type ClusterInsert = typeof clusters.$inferInsert
export type ClusterMemberRow = typeof clusterMembers.$inferSelect
export type ClusterMemberInsert = typeof clusterMembers.$inferInsert
export type AirGatewayAffinityRow = typeof airGatewayAffinity.$inferSelect
export type AirGatewayAffinityInsert = typeof airGatewayAffinity.$inferInsert
export type BoundaryRow = typeof boundaries.$inferSelect
export type BoundaryInsert = typeof boundaries.$inferInsert
export type AreaPointRow = typeof areaPoints.$inferSelect
export type AreaPointInsert = typeof areaPoints.$inferInsert
