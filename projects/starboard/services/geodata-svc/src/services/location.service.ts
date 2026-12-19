import {
  rankGateways,
  resolveLocation,
  scoreLocationHit,
  type GatewayCandidate,
  type LocationHit,
  type ResolveCandidate,
} from "@workspace/geodata"

import type { LocationDao } from "../dao/location.dao"

export class LocationService {
  constructor(private readonly dao: LocationDao) {}

  async search(input: {
    q: string
    kinds?: string[]
    countryCode?: string
    limit?: number
  }): Promise<LocationHit[]> {
    const limit = Math.min(Math.max(input.limit ?? 20, 1), 50)
    const q = input.q.trim()
    if (!q) {
      return this.dao.listActive({
        kinds: input.kinds,
        countryCode: input.countryCode,
        limit,
      })
    }

    const hits = await this.dao.search({
      q,
      kinds: input.kinds,
      countryCode: input.countryCode,
      limit: limit * 2,
    })

    return hits
      .map((hit) => ({
        ...hit,
        score: scoreLocationHit(hit, {
          q,
          preferKinds: input.kinds,
        }),
      }))
      .sort((a, b) => (b.score ?? 0) - (a.score ?? 0))
      .slice(0, limit)
  }

  async getByCode(code: string): Promise<LocationHit | null> {
    return this.dao.getByCode(code)
  }

  async resolve(input: {
    text: string
    countryHint?: string
    preferKinds?: string[]
    limit?: number
  }): Promise<ResolveCandidate[]> {
    const shortlist = await this.dao.search({
      q: input.text,
      kinds: input.preferKinds,
      countryCode: input.countryHint,
      limit: Math.min(Math.max(input.limit ?? 25, 1), 50),
    })
    return resolveLocation({
      text: input.text,
      countryHint: input.countryHint,
      preferKinds: input.preferKinds,
      candidates: shortlist,
    }).slice(0, 10)
  }

  async gateways(input: {
    lat: number
    lng: number
    kinds?: string[]
    countryCode?: string
    radiusKm?: number
    limit?: number
  }): Promise<GatewayCandidate[]> {
    const limit = Math.min(Math.max(input.limit ?? 10, 1), 50)
    const radiusKm = input.radiusKm ?? 400
    const nearby = await this.dao.listNearby({
      lat: input.lat,
      lng: input.lng,
      radiusKm,
      kinds: input.kinds,
      countryCode: input.countryCode,
      limit,
    })
    return rankGateways(nearby, {
      lat: input.lat,
      lng: input.lng,
      preferKinds: input.kinds,
      limit,
    })
  }
}
