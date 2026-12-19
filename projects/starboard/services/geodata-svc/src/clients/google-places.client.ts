import {
  mapAutocompletePrediction,
  mapGeocodeResult,
  mapPlaceDetails,
  type GeocodeResult,
  type PlaceAddress,
  type PlacePrediction,
} from "@workspace/geodata"

const AUTOCOMPLETE_URL =
  "https://maps.googleapis.com/maps/api/place/autocomplete/json"
const DETAILS_URL = "https://maps.googleapis.com/maps/api/place/details/json"
const GEOCODE_URL = "https://maps.googleapis.com/maps/api/geocode/json"
const TEXT_SEARCH_URL =
  "https://maps.googleapis.com/maps/api/place/textsearch/json"

export type GooglePlacesClientOptions = {
  apiKey: string
  fetchImpl?: typeof fetch
}

export class GooglePlacesClient {
  private readonly apiKey: string
  private readonly fetchImpl: typeof fetch

  constructor(options: GooglePlacesClientOptions) {
    this.apiKey = options.apiKey
    this.fetchImpl = options.fetchImpl ?? fetch
  }

  async autocomplete(input: {
    query: string
    types?: string
  }): Promise<PlacePrediction[]> {
    const params = new URLSearchParams({
      input: input.query,
      key: this.apiKey,
    })
    if (input.types) params.set("types", input.types)

    const data = await this.getJson<{
      status: string
      predictions?: Array<{
        place_id?: string
        description?: string
        structured_formatting?: {
          main_text?: string
          secondary_text?: string
        }
      }>
      error_message?: string
    }>(`${AUTOCOMPLETE_URL}?${params}`)

    if (data.status === "ZERO_RESULTS") return []
    if (data.status !== "OK") {
      throw new Error(
        data.error_message ?? `Places autocomplete failed: ${data.status}`
      )
    }
    return (data.predictions ?? []).map(mapAutocompletePrediction)
  }

  async placeDetails(placeId: string): Promise<PlaceAddress> {
    const params = new URLSearchParams({
      place_id: placeId,
      key: this.apiKey,
      fields: "place_id,formatted_address,address_component,geometry",
    })
    const data = await this.getJson<{
      status: string
      result?: {
        place_id?: string
        formatted_address?: string
        address_components?: Array<{
          long_name?: string
          short_name?: string
          types?: string[]
        }>
        geometry?: { location?: { lat?: number; lng?: number } }
      }
      error_message?: string
    }>(`${DETAILS_URL}?${params}`)

    if (data.status !== "OK" || !data.result) {
      throw new Error(
        data.error_message ?? `Place details failed: ${data.status}`
      )
    }
    return mapPlaceDetails(data.result)
  }

  async geocode(input: {
    address: string
    countryHint?: string
  }): Promise<GeocodeResult | null> {
    const primary = await this.geocodeOnce(input.address, input.countryHint)
    if (primary) return primary
    if (input.countryHint) {
      return this.geocodeOnce(input.address)
    }
    return this.textSearchFallback(input.address)
  }

  private async geocodeOnce(
    address: string,
    countryHint?: string
  ): Promise<GeocodeResult | null> {
    const params = new URLSearchParams({
      address,
      key: this.apiKey,
      language: "en",
    })
    if (countryHint) {
      params.set("components", `country:${countryHint.toUpperCase()}`)
    }

    const data = await this.getJson<{
      status: string
      results?: Array<{
        place_id?: string
        formatted_address?: string
        partial_match?: boolean
        address_components?: Array<{
          long_name?: string
          short_name?: string
          types?: string[]
        }>
        geometry?: {
          location?: { lat?: number; lng?: number }
          location_type?: string
        }
      }>
      error_message?: string
    }>(`${GEOCODE_URL}?${params}`)

    if (data.status === "ZERO_RESULTS") return null
    if (data.status !== "OK") {
      throw new Error(data.error_message ?? `Geocode failed: ${data.status}`)
    }
    const first = data.results?.[0]
    return first ? mapGeocodeResult(first) : null
  }

  private async textSearchFallback(
    query: string
  ): Promise<GeocodeResult | null> {
    const params = new URLSearchParams({
      query,
      key: this.apiKey,
    })
    const data = await this.getJson<{
      status: string
      results?: Array<{
        place_id?: string
        formatted_address?: string
        geometry?: { location?: { lat?: number; lng?: number } }
      }>
      error_message?: string
    }>(`${TEXT_SEARCH_URL}?${params}`)

    if (data.status === "ZERO_RESULTS") return null
    if (data.status !== "OK") {
      throw new Error(
        data.error_message ?? `Places text search failed: ${data.status}`
      )
    }
    const first = data.results?.[0]
    if (!first) return null
    return mapGeocodeResult({
      place_id: first.place_id,
      formatted_address: first.formatted_address,
      geometry: {
        location: first.geometry?.location,
        location_type: "APPROXIMATE",
      },
    })
  }

  private async getJson<T>(url: string): Promise<T> {
    const res = await this.fetchImpl(url, {
      method: "GET",
      headers: { accept: "application/json" },
    })
    if (!res.ok) {
      throw new Error(`Google Places HTTP ${res.status}`)
    }
    return (await res.json()) as T
  }
}

export function resolveGoogleApiKey(
  env: NodeJS.ProcessEnv = process.env
): string | null {
  const key =
    env.GOOGLE_GEOCODE_API_KEY?.trim() || env.GOOGLE_MAPS_API_KEY?.trim()
  return key || null
}
