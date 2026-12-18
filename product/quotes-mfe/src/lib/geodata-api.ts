export type GeodataLocationHit = {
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
  score?: number
}

export type PlacePrediction = {
  placeId: string
  description: string
  mainText: string
  secondaryText: string
}

export type PlaceAddress = {
  placeId: string
  formattedAddress: string
  placeName: string
  streetNumber: string
  route: string
  city: string
  state: string
  zipcode: string
  country: string
  lat: number | null
  lng: number | null
}

export type GeocodeResult = {
  formattedAddress: string | null
  placeId: string | null
  city: string | null
  state: string | null
  country: string | null
  countryCode: string | null
  postalCode: string | null
  street: string | null
  lat: number | null
  lng: number | null
  locationType: string | null
  partialMatch: boolean
}

export type GatewayCandidate = {
  location: GeodataLocationHit
  distanceKm: number
  score: number
}

async function parseJson<T>(res: Response): Promise<T> {
  if (!res.ok) {
    const text = await res.text().catch(() => "")
    throw new Error(text || `Request failed (${res.status})`)
  }
  return (await res.json()) as T
}

export function toQuoteLocationKind(
  kinds: string[]
): "seaport" | "airport" | "inland" {
  if (kinds.includes("airport")) return "airport"
  if (kinds.includes("seaport") || kinds.includes("inland_water")) {
    return "seaport"
  }
  return "inland"
}

export async function searchGeodataLocations(
  q = "",
  limit = 20,
  opts?: { kinds?: string[]; countryCode?: string }
): Promise<GeodataLocationHit[]> {
  const params = new URLSearchParams()
  if (q.trim()) params.set("q", q.trim())
  params.set("limit", String(limit))
  if (opts?.kinds?.length) params.set("kinds", opts.kinds.join(","))
  if (opts?.countryCode) params.set("countryCode", opts.countryCode)
  const res = await fetch(`/api/v1/geodata/locations/search?${params}`, {
    credentials: "include",
  })
  const body = await parseJson<{ hits: GeodataLocationHit[] }>(res)
  return body.hits
}

export async function getGeodataLocation(
  code: string
): Promise<GeodataLocationHit | null> {
  const res = await fetch(
    `/api/v1/geodata/locations/${encodeURIComponent(code)}`,
    { credentials: "include" }
  )
  if (res.status === 404) return null
  const body = await parseJson<{ location: GeodataLocationHit }>(res)
  return body.location
}

export async function resolveGeodataLocation(input: {
  text: string
  countryHint?: string
  preferKinds?: string[]
  limit?: number
}): Promise<Array<{ location: GeodataLocationHit; reason: string; score: number }>> {
  const res = await fetch("/api/v1/geodata/locations/resolve", {
    method: "POST",
    credentials: "include",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(input),
  })
  const body = await parseJson<{
    candidates: Array<{
      location: GeodataLocationHit
      reason: string
      score: number
    }>
  }>(res)
  return body.candidates
}

export async function findGateways(input: {
  lat: number
  lng: number
  kinds?: string[]
  countryCode?: string
  radiusKm?: number
  limit?: number
}): Promise<GatewayCandidate[]> {
  const res = await fetch("/api/v1/geodata/locations/gateways", {
    method: "POST",
    credentials: "include",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(input),
  })
  const body = await parseJson<{ gateways: GatewayCandidate[] }>(res)
  return body.gateways
}

export async function autocompletePlaces(
  input: string,
  opts?: { types?: string; limit?: number }
): Promise<PlacePrediction[]> {
  const params = new URLSearchParams({ input })
  if (opts?.types) params.set("types", opts.types)
  if (opts?.limit) params.set("limit", String(opts.limit))
  const res = await fetch(`/api/v1/geodata/places/autocomplete?${params}`, {
    credentials: "include",
  })
  if (res.status === 503) return []
  const body = await parseJson<{ predictions: PlacePrediction[] }>(res)
  return body.predictions
}

export async function getPlaceDetails(
  placeId: string
): Promise<PlaceAddress | null> {
  const params = new URLSearchParams({ place_id: placeId })
  const res = await fetch(`/api/v1/geodata/places/details?${params}`, {
    credentials: "include",
  })
  if (res.status === 404 || res.status === 503) return null
  const body = await parseJson<{ address: PlaceAddress }>(res)
  return body.address
}

export async function geocodeAddress(input: {
  address: string
  countryHint?: string
}): Promise<GeocodeResult | null> {
  const res = await fetch("/api/v1/geodata/places/geocode", {
    method: "POST",
    credentials: "include",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(input),
  })
  if (res.status === 404 || res.status === 503) return null
  const body = await parseJson<{ result: GeocodeResult }>(res)
  return body.result
}
