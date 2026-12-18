import type { CachePort } from "@workspace/cache"
import type {
  GeocodeResult,
  PlaceAddress,
  PlacePrediction,
} from "@workspace/geodata"

import type { GooglePlacesClient } from "../clients/google-places.client"

const AUTOCOMPLETE_TTL_SEC = 5 * 60
const DETAILS_TTL_SEC = 24 * 60 * 60
const GEOCODE_TTL_SEC = 60 * 60

export class PlacesService {
  constructor(
    private readonly client: GooglePlacesClient | null,
    private readonly cache: CachePort
  ) {}

  configured(): boolean {
    return this.client != null
  }

  async autocomplete(input: {
    query: string
    types?: string
    limit?: number
  }): Promise<PlacePrediction[]> {
    const query = input.query.trim()
    if (!query) return []
    if (!this.client) return []

    const limit = Math.min(Math.max(input.limit ?? 8, 1), 20)
    const cacheKey = `geodata:places:ac:${input.types ?? ""}:${query.toLowerCase()}:${limit}`
    const cached = await this.cache.get<PlacePrediction[]>(cacheKey)
    if (cached) return cached.slice(0, limit)

    const isZipLike = /^\d{3,5}|^[A-Z]\d[A-Z]/i.test(query)
    let predictions: PlacePrediction[]
    if (isZipLike && !input.types) {
      const [postal, general] = await Promise.all([
        this.client.autocomplete({ query, types: "postal_code" }),
        this.client.autocomplete({ query }),
      ])
      const seen = new Set<string>()
      predictions = []
      for (const p of [...postal, ...general]) {
        if (!p.placeId || seen.has(p.placeId)) continue
        seen.add(p.placeId)
        predictions.push(p)
      }
    } else {
      predictions = await this.client.autocomplete({
        query,
        types: input.types,
      })
    }

    const sliced = predictions.slice(0, limit)
    await this.cache.set(cacheKey, sliced, { ex: AUTOCOMPLETE_TTL_SEC })
    return sliced
  }

  async placeDetails(placeId: string): Promise<PlaceAddress | null> {
    const id = placeId.trim()
    if (!id) return null
    if (!this.client) return null

    const cacheKey = `geodata:places:details:${id}`
    const cached = await this.cache.get<PlaceAddress>(cacheKey)
    if (cached) return cached

    const details = await this.client.placeDetails(id)
    await this.cache.set(cacheKey, details, { ex: DETAILS_TTL_SEC })
    return details
  }

  async geocode(input: {
    address: string
    countryHint?: string
  }): Promise<GeocodeResult | null> {
    const address = input.address.trim()
    if (!address) return null
    if (!this.client) return null

    const hint = input.countryHint?.toUpperCase() ?? ""
    const cacheKey = `geodata:places:geocode:${hint}:${address.toLowerCase()}`
    const cached = await this.cache.get<GeocodeResult>(cacheKey)
    if (cached) return cached

    const result = await this.client.geocode({
      address,
      countryHint: input.countryHint,
    })
    if (result) {
      await this.cache.set(cacheKey, result, { ex: GEOCODE_TTL_SEC })
    }
    return result
  }
}
