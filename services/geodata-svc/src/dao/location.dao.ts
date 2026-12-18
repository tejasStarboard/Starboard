import type { LocationHit } from "@workspace/geodata"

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
