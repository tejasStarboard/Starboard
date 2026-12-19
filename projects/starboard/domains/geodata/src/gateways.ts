import { distanceKm, scoreGatewayCandidate } from "./score"
import type { LocationHit } from "./types"

export type GatewayQuery = {
  lat: number
  lng: number
  preferKinds?: string[]
  limit?: number
}

export type GatewayCandidate = {
  location: LocationHit
  distanceKm: number
  score: number
}

/**
 * Rank coded terminals near a door lat/lng (higher score is better).
 */
export function rankGateways(
  candidates: LocationHit[],
  query: GatewayQuery
): GatewayCandidate[] {
  const door = { lat: query.lat, lng: query.lng }
  const prefer = query.preferKinds
  const limit = Math.min(Math.max(query.limit ?? 10, 1), 50)

  const ranked: GatewayCandidate[] = []
  for (const location of candidates) {
    if (location.lat == null || location.lng == null) continue
    if (prefer?.length) {
      const overlap = location.kinds.some((k) => prefer.includes(k))
      if (!overlap) continue
    }
    const score = scoreGatewayCandidate(location, door)
    if (!Number.isFinite(score)) continue
    ranked.push({
      location: { ...location, score },
      distanceKm:
        Math.round(
          distanceKm(door, { lat: location.lat, lng: location.lng }) * 10
        ) / 10,
      score,
    })
  }

  return ranked.sort((a, b) => b.score - a.score).slice(0, limit)
}
