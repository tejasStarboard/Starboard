import type { LocationHit } from "@workspace/geodata"

export type LocationSearchInput = {
  q: string
  kinds?: string[]
  countryCode?: string
  limit: number
}

export interface LocationDao {
  search(input: LocationSearchInput): Promise<LocationHit[]>
  getByCode(code: string): Promise<LocationHit | null>
}
