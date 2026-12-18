import type { LocationHit } from "./types"
import { normalizeAliasKey, normalizeCode } from "./normalize"

export type ScoreQuery = {
  q: string
  preferKinds?: string[]
}

/**
 * Rank a location against a free-text query.
 * Higher is better. Intended for in-memory re-rank after a DB shortlist.
 */
export function scoreLocationHit(hit: LocationHit, query: ScoreQuery): number {
  const q = query.q.trim()
  if (!q) return 0

  const codeQ = normalizeCode(q)
  const keyQ = normalizeAliasKey(q)
  let score = 0

  if (hit.code === codeQ) score += 1000
  if (hit.iataCode && hit.iataCode === codeQ) score += 950

  const nameKey = normalizeAliasKey(hit.nameAscii || hit.name)
  const cityKey = hit.city ? normalizeAliasKey(hit.city) : ""
  const displayKey = hit.displayName ? normalizeAliasKey(hit.displayName) : ""

  if (nameKey === keyQ || displayKey === keyQ) score += 500
  else if (nameKey.startsWith(keyQ) || displayKey.startsWith(keyQ)) score += 300
  else if (nameKey.includes(keyQ) || displayKey.includes(keyQ)) score += 150

  if (cityKey === keyQ) score += 200
  else if (cityKey.startsWith(keyQ)) score += 100

  if (query.preferKinds?.length) {
    const overlap = hit.kinds.filter((k) => query.preferKinds!.includes(k))
    score += overlap.length * 40
  }

  const teu = Number(hit.teuMillions ?? 0)
  if (Number.isFinite(teu) && teu > 0) score += Math.min(teu, 50)

  const cargo = Number(hit.cargoTonnesMillions ?? 0)
  if (Number.isFinite(cargo) && cargo > 0) score += Math.min(cargo * 10, 40)

  if (hit.placeRole === "main") score += 25
  if (hit.scheduledService) score += 15

  return score
}

/** Haversine distance in km. */
export function distanceKm(
  a: { lat: number; lng: number },
  b: { lat: number; lng: number }
): number {
  const toRad = (d: number) => (d * Math.PI) / 180
  const R = 6371
  const dLat = toRad(b.lat - a.lat)
  const dLng = toRad(b.lng - a.lng)
  const lat1 = toRad(a.lat)
  const lat2 = toRad(b.lat)
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2
  return 2 * R * Math.asin(Math.sqrt(h))
}

/**
 * Door → gateway score: closer + higher cargo wins.
 * Returns higher-is-better.
 */
export function scoreGatewayCandidate(
  hit: LocationHit,
  door: { lat: number; lng: number }
): number {
  if (hit.lat == null || hit.lng == null) return -Infinity
  const km = distanceKm(door, { lat: hit.lat, lng: hit.lng })
  const cargo = Number(hit.cargoTonnesMillions ?? 0)
  const classBoost =
    hit.airportClass === "large_airport"
      ? 30
      : hit.airportClass === "medium_airport"
        ? 10
        : 0
  const scheduled = hit.scheduledService ? 20 : 0
  return scheduled + classBoost + Math.min(cargo * 15, 60) - km * 0.35
}
