import {
  getGeodataLocation,
  getNearbySeaports,
  type GeodataLocationHit,
} from "@/geodata/api"
import type { FclNearbyPort, FclResolvedPlace } from "@/rates/fcl/types"
import { NEAREST_KM, type PortRole } from "@/rates/match/resolve"

/** Stand-in ports a carrier search may try. */
const NEARBY_LIMIT = 10

export async function resolvePlace(
  code: string,
  role: PortRole
): Promise<FclResolvedPlace> {
  const location = await getGeodataLocation(code)
  if (!location) {
    throw new Error(
      role === "origin" ? "Select an origin" : "Select a destination"
    )
  }

  return {
    code: location.code,
    name: nameOf(location),
    countryCode: location.countryCode,
    lat: location.lat,
    lng: location.lng,
    nearby: await nearbyPorts(location),
  }
}

async function nearbyPorts(
  location: GeodataLocationHit
): Promise<FclNearbyPort[]> {
  const { code, lat, lng, countryCode } = location
  if (lat == null || lng == null) return []

  // Only a fallback, so the search goes on without it.
  const found = await getNearbySeaports({
    lat,
    lng,
    countryCode,
    radiusKm: NEAREST_KM,
  }).catch(() => [])

  return found
    .flatMap(({ location: port, distanceKm }) =>
      port.code === code || port.lat == null || port.lng == null
        ? []
        : [
            {
              code: port.code,
              name: nameOf(port),
              lat: port.lat,
              lng: port.lng,
              distanceKm,
            },
          ]
    )
    .filter((port) => port.distanceKm <= NEAREST_KM)
    .sort((left, right) => left.distanceKm - right.distanceKm)
    .slice(0, NEARBY_LIMIT)
}

function nameOf(location: GeodataLocationHit): string {
  return location.city?.trim() || location.name
}
