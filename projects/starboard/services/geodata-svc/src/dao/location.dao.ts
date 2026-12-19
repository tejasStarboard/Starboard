import type { Db } from "@workspace/db"
import {
  aliases,
  locations,
  type LocationRow,
} from "@workspace/db/schema/geodata"
import {
  normalizeAliasKey,
  normalizeCode,
  type LocationHit,
} from "@workspace/geodata"
import { and, eq, ilike, isNotNull, or, sql } from "drizzle-orm"

export type LocationSearchInput = {
  q: string
  kinds?: string[]
  countryCode?: string
  limit: number
}

export type LocationNearbyInput = {
  lat: number
  lng: number
  radiusKm: number
  kinds?: string[]
  countryCode?: string
  limit: number
}

export type LocationListInput = {
  kinds?: string[]
  countryCode?: string
  limit: number
}

export interface LocationDao {
  search(input: LocationSearchInput): Promise<LocationHit[]>
  getByCode(code: string): Promise<LocationHit | null>
  listActive(input: LocationListInput): Promise<LocationHit[]>
  listNearby(input: LocationNearbyInput): Promise<LocationHit[]>
}

function detailText(
  details: LocationRow["details"],
  key: string
): string | null {
  const value = details[key]
  return typeof value === "string" && value.trim() ? value : null
}

function detailBool(
  details: LocationRow["details"],
  key: string
): boolean | null {
  const value = details[key]
  return typeof value === "boolean" ? value : null
}

function mapRow(row: LocationRow): LocationHit {
  return {
    id: row.id,
    code: row.code,
    iataCode: row.iataCode,
    kinds: row.kinds ?? [],
    name: row.name,
    nameAscii: row.nameAscii,
    displayName: row.displayName,
    city: row.city,
    countryCode: row.countryCode,
    countryName: row.countryName,
    subdivision: row.subdivision,
    lat: row.lat,
    lng: row.lng,
    teuMillions: detailText(row.details, "teuMillions"),
    cargoTonnesMillions: detailText(row.details, "cargoTonnesMillions"),
    airportClass: detailText(row.details, "airportClass"),
    scheduledService: detailBool(row.details, "scheduledService"),
    placeId: row.placeId,
    placeRole: detailText(row.details, "placeRole"),
  }
}

function kindsFilter(kinds: string[] | undefined) {
  if (!kinds?.length) return null
  return sql`${locations.kinds} && ${sql`ARRAY[${sql.join(
    kinds.map((k) => sql`${k}`),
    sql`, `
  )}]::text[]`}`
}

export const LocationDao = class implements LocationDao {
  constructor(private readonly db: Db) {}

  async getByCode(code: string): Promise<LocationHit | null> {
    const normalized = normalizeCode(code)
    const rows = await this.db
      .select()
      .from(locations)
      .where(
        and(
          eq(locations.isActive, true),
          or(eq(locations.code, normalized), eq(locations.iataCode, normalized))
        )
      )
      .limit(1)
    const row = rows[0]
    return row ? mapRow(row) : null
  }

  async listActive(input: LocationListInput): Promise<LocationHit[]> {
    const filters = [eq(locations.isActive, true)]
    if (input.countryCode) {
      filters.push(eq(locations.countryCode, input.countryCode.toUpperCase()))
    }
    const kinds = kindsFilter(input.kinds)
    if (kinds) filters.push(kinds)

    const rows = await this.db
      .select()
      .from(locations)
      .where(and(...filters))
      .orderBy(sql`${locations.nameAscii} asc`)
      .limit(input.limit)
    return rows.map(mapRow)
  }

  async listNearby(input: LocationNearbyInput): Promise<LocationHit[]> {
    const radius = Math.min(Math.max(input.radiusKm, 1), 2000)
    const latDelta = radius / 111
    const cosLat = Math.max(Math.cos((input.lat * Math.PI) / 180), 0.2)
    const lngDelta = radius / (111 * cosLat)

    const filters = [
      eq(locations.isActive, true),
      isNotNull(locations.lat),
      isNotNull(locations.lng),
      sql`${locations.lat} BETWEEN ${input.lat - latDelta} AND ${input.lat + latDelta}`,
      sql`${locations.lng} BETWEEN ${input.lng - lngDelta} AND ${input.lng + lngDelta}`,
    ]
    if (input.countryCode) {
      filters.push(eq(locations.countryCode, input.countryCode.toUpperCase()))
    }
    const kinds = kindsFilter(input.kinds)
    if (kinds) filters.push(kinds)

    const rows = await this.db
      .select()
      .from(locations)
      .where(and(...filters))
      .limit(Math.min(input.limit * 5, 500))
    return rows.map(mapRow)
  }

  async search(input: LocationSearchInput): Promise<LocationHit[]> {
    const q = input.q.trim()
    if (!q) return []

    const code = normalizeCode(q)
    const key = normalizeAliasKey(q)
    const pattern = `%${key}%`
    const filters = [eq(locations.isActive, true)]

    if (input.countryCode) {
      filters.push(eq(locations.countryCode, input.countryCode.toUpperCase()))
    }

    const kinds = kindsFilter(input.kinds)
    if (kinds) filters.push(kinds)

    const byCode = await this.db
      .select()
      .from(locations)
      .where(
        and(
          ...filters,
          or(eq(locations.code, code), eq(locations.iataCode, code))
        )
      )
      .limit(input.limit)

    const byName = await this.db
      .select()
      .from(locations)
      .where(
        and(
          ...filters,
          or(
            ilike(locations.nameAscii, pattern),
            ilike(locations.name, pattern),
            ilike(locations.city, pattern),
            ilike(locations.displayName, pattern)
          )
        )
      )
      .limit(input.limit)

    const byAlias = await this.db
      .select({ location: locations })
      .from(aliases)
      .innerJoin(locations, eq(aliases.locationId, locations.id))
      .where(and(...filters, eq(aliases.normalized, key)))
      .limit(input.limit)

    const merged = new Map<string, LocationHit>()
    for (const row of byCode) merged.set(row.id, mapRow(row))
    for (const row of byName) merged.set(row.id, mapRow(row))
    for (const { location } of byAlias)
      merged.set(location.id, mapRow(location))

    return [...merged.values()].slice(0, input.limit)
  }
}
