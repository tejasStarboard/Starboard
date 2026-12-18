import type { Db } from "@workspace/db"
import { aliases, locations } from "@workspace/db/schema/geodata"
import type { LocationHit } from "@workspace/geodata"
import { normalizeAliasKey, normalizeCode } from "@workspace/geodata"
import { and, eq, ilike, or, sql } from "drizzle-orm"

import type { LocationDao, LocationSearchInput } from "./location.dao"

function mapRow(row: typeof locations.$inferSelect): LocationHit {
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
    teuMillions: row.teuMillions,
    cargoTonnesMillions: row.cargoTonnesMillions,
    airportClass: row.airportClass,
    scheduledService: row.scheduledService,
    placeId: row.placeId,
    placeRole: row.placeRole,
  }
}

export class DrizzleLocationDao implements LocationDao {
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

    if (input.kinds?.length) {
      filters.push(
        sql`${locations.kinds} && ${sql`ARRAY[${sql.join(
          input.kinds.map((k) => sql`${k}`),
          sql`, `
        )}]::text[]`}`
      )
    }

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
    for (const { location } of byAlias) merged.set(location.id, mapRow(location))

    return [...merged.values()].slice(0, input.limit)
  }
}
