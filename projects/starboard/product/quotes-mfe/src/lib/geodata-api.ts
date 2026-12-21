import { ApiHttpError, apiRequest } from "@workspace/api-client"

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

function isStatus(err: unknown, status: number): boolean {
  return err instanceof ApiHttpError && err.status === status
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
  const body = await apiRequest<{ hits: GeodataLocationHit[] }>(
    `/api/v1/geodata/locations/search?${params}`
  )
  return body.hits
}

export async function getGeodataLocation(
  code: string
): Promise<GeodataLocationHit | null> {
  try {
    const body = await apiRequest<{ location: GeodataLocationHit }>(
      `/api/v1/geodata/locations/${encodeURIComponent(code)}`
    )
    return body.location
  } catch (err) {
    if (isStatus(err, 404)) return null
    throw err
  }
}

export async function resolveLaneEndpoint(value: string | null | undefined) {
  const raw = value?.trim() ?? ""
  if (!raw) {
    return { value: "", code: null, name: null, countryCode: null }
  }
  if (/^[A-Za-z]{2}[A-Za-z0-9]{3}$/.test(raw)) {
    const byCode = await getGeodataLocation(raw)
    if (byCode) {
      return {
        value: raw,
        code: byCode.code,
        name: byCode.name,
        countryCode: byCode.countryCode,
      }
    }
  }
  const hits = await searchGeodataLocations(raw, 5).catch(() => [])
  const match =
    hits.find(
      (hit) =>
        hit.code.toLowerCase() === raw.toLowerCase() ||
        hit.name.toLowerCase() === raw.toLowerCase()
    ) ?? hits[0]
  return {
    value: raw,
    code: match?.code ?? raw,
    name: match?.name ?? raw,
    countryCode: match?.countryCode ?? null,
  }
}

export async function resolveGeodataLocation(input: {
  text: string
  countryHint?: string
  preferKinds?: string[]
  limit?: number
}): Promise<
  Array<{ location: GeodataLocationHit; reason: string; score: number }>
> {
  const body = await apiRequest<{
    candidates: Array<{
      location: GeodataLocationHit
      reason: string
      score: number
    }>
  }>("/api/v1/geodata/locations/resolve", {
    method: "POST",
    body: JSON.stringify(input),
  })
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
  const body = await apiRequest<{ gateways: GatewayCandidate[] }>(
    "/api/v1/geodata/locations/gateways",
    {
      method: "POST",
      body: JSON.stringify(input),
    }
  )
  return body.gateways
}

export async function autocompletePlaces(
  input: string,
  opts?: { types?: string; limit?: number }
): Promise<PlacePrediction[]> {
  const params = new URLSearchParams({ input })
  if (opts?.types) params.set("types", opts.types)
  if (opts?.limit) params.set("limit", String(opts.limit))
  try {
    const body = await apiRequest<{ predictions: PlacePrediction[] }>(
      `/api/v1/geodata/places/autocomplete?${params}`
    )
    return body.predictions
  } catch (err) {
    if (isStatus(err, 503)) return []
    throw err
  }
}

export async function getPlaceDetails(
  placeId: string
): Promise<PlaceAddress | null> {
  const params = new URLSearchParams({ place_id: placeId })
  try {
    const body = await apiRequest<{ address: PlaceAddress }>(
      `/api/v1/geodata/places/details?${params}`
    )
    return body.address
  } catch (err) {
    if (isStatus(err, 404) || isStatus(err, 503)) return null
    throw err
  }
}

export async function geocodeAddress(input: {
  address: string
  countryHint?: string
}): Promise<GeocodeResult | null> {
  try {
    const body = await apiRequest<{ result: GeocodeResult }>(
      "/api/v1/geodata/places/geocode",
      {
        method: "POST",
        body: JSON.stringify(input),
      }
    )
    return body.result
  } catch (err) {
    if (isStatus(err, 404) || isStatus(err, 503)) return null
    throw err
  }
}
