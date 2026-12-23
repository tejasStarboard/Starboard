import type { FclPortSubstitution, FclResolvedPlace } from "@/rates/fcl/types"
import {
  kmBetween,
  pickByCode,
  pickByName,
  type PortCandidate,
} from "@/rates/match/pick"
import {
  cleanName,
  MAX_SPELLINGS,
  nameKey,
  spellings,
} from "@/rates/match/terms"

/** Set when the carrier's port is not plainly the one asked for. */
export type PortNote = {
  used: string
  code: string | null
  distanceKm: number | null
}

export type PortMatch<T> = { port: T; note: PortNote | null }

export type PortRole = "origin" | "destination"

/** How far away a stand-in port may be. */
export const NEAREST_KM = 150

export async function matchPort<T extends PortCandidate>({
  place,
  search,
  searchCodes = false,
}: {
  place: FclResolvedPlace
  search: (term: string) => Promise<T[]>
  /** The carrier's search also understands port codes. */
  searchCodes?: boolean
}): Promise<PortMatch<T> | null> {
  const seen: T[] = []
  if (searchCodes) {
    seen.push(...(await search(place.code)))
    const coded = pickByCode(seen, place)
    if (coded) return { port: coded, note: null }
  }

  const strict: string[] = []
  const loose: string[] = []
  const limit = searchCodes ? MAX_SPELLINGS - 1 : MAX_SPELLINGS
  for (const spelling of spellings(place.name).slice(0, limit)) {
    seen.push(...(await search(spelling.text)))
    ;(spelling.loose ? loose : strict).push(spelling.text)

    const coded = pickByCode(seen, place)
    if (coded) return { port: coded, note: null }
    const named = pickByName(seen, place, strict)
    if (named) return { port: named, note: null }
    const guessed = pickByName(seen, place, loose)
    if (guessed) {
      return {
        port: guessed,
        note: noteFor(guessed, place, kmBetween(place, guessed)),
      }
    }
  }

  return nearestPort(place, search, searchCodes)
}

/** Tries our closest seaports until the carrier knows one of them. */
async function nearestPort<T extends PortCandidate>(
  place: FclResolvedPlace,
  search: (term: string) => Promise<T[]>,
  searchCodes: boolean
): Promise<PortMatch<T> | null> {
  for (const near of place.nearby ?? []) {
    const term = cleanName(near.name)
    const hits = [
      ...(searchCodes ? await search(near.code) : []),
      ...(await search(term)),
    ]
    const target = {
      code: near.code,
      countryCode: place.countryCode,
      lat: near.lat,
      lng: near.lng,
    }
    const hit =
      pickByCode(hits, target) ?? pickByName(hits, target, [near.name, term])
    if (!hit) continue

    const km = kmBetween(place, hit) ?? near.distanceKm
    if (km > NEAREST_KM) continue
    return { port: hit, note: noteFor(hit, place, km) }
  }
  return null
}

function noteFor(
  port: PortCandidate,
  place: FclResolvedPlace,
  km: number | null
): PortNote | null {
  const used = port.names[0] ?? ""
  if (nameKey(used) === nameKey(place.name)) return null
  return {
    used,
    code: port.codes.find(Boolean) ?? null,
    distanceKm: km === null ? null : Math.round(km),
  }
}

export function noPortMessage(
  carrierName: string,
  role: PortRole,
  place: FclResolvedPlace
): string {
  return place.nearby?.length
    ? `${carrierName} has no port near this ${role}.`
    : `${carrierName} does not list this ${role}.`
}

/** The place to show on offers, which is the port actually searched. */
export function usedPlace(
  place: FclResolvedPlace,
  note: PortNote | null
): FclResolvedPlace {
  if (!note) return place
  return { ...place, name: note.used, code: note.code ?? place.code }
}

export function portSubstitutions(
  carrierName: string,
  ports: Array<{
    role: PortRole
    place: FclResolvedPlace
    note: PortNote | null
  }>
): FclPortSubstitution[] {
  return ports.flatMap(({ role, place, note }) =>
    note
      ? [
          {
            carrierName,
            role,
            requested: place.name,
            used: note.used,
            distanceKm: note.distanceKm,
          },
        ]
      : []
  )
}
