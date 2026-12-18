export const LOCATION_KINDS = [
  "seaport",
  "airport",
  "rail",
  "road",
  "inland_water",
  "multimodal",
  "other",
] as const

export type LocationKind = (typeof LOCATION_KINDS)[number]

export const PLACE_ROLES = [
  "main",
  "terminal",
  "rail_ramp",
  "depot",
  "airport",
  "satellite",
] as const

export type PlaceRole = (typeof PLACE_ROLES)[number]

export type LocationHit = {
  id: string
  code: string
  iataCode: string | null
  kinds: string[]
  name: string
  nameAscii: string
  displayName: string | null
  city: string | null
  countryCode: string
  countryName: string
  subdivision: string | null
  lat: number | null
  lng: number | null
  teuMillions: string | null
  cargoTonnesMillions: string | null
  airportClass: string | null
  scheduledService: boolean | null
  placeId: string | null
  placeRole: string | null
  score?: number
}

export type ResolveCandidate = {
  location: LocationHit
  reason: "code" | "iata" | "alias" | "name" | "learned"
  score: number
}
