import { nameKey } from "@/rates/match/terms"

/** What a carrier tells us about one of its ports. */
export type PortCandidate = {
  /** City names the carrier uses, main one first. */
  names: string[]
  /** A longer label that starts with the city name. */
  fullName?: string
  countryCode: string
  codes: Array<string | null>
  lat: number | null
  lng: number | null
  /** The carrier can load containers here. */
  preferred: boolean
}

type Point = { lat?: number | null; lng?: number | null }

/** Same name further apart than this is another place. */
const SAME_NAME_KM = 100

export function kmBetween(from: Point, to: Point): number | null {
  if (
    from.lat == null ||
    from.lng == null ||
    to.lat == null ||
    to.lng == null
  ) {
    return null
  }
  const radians = (degrees: number) => (degrees * Math.PI) / 180
  const half =
    Math.sin(radians(to.lat - from.lat) / 2) ** 2 +
    Math.cos(radians(from.lat)) *
      Math.cos(radians(to.lat)) *
      Math.sin(radians(to.lng - from.lng) / 2) ** 2
  return 2 * 6371 * Math.asin(Math.sqrt(half))
}

export function pickByCode<T extends PortCandidate>(
  hits: T[],
  place: { code: string; countryCode: string }
): T | null {
  const code = place.code.toUpperCase()
  return best(
    inCountry(hits, place.countryCode).filter((hit) =>
      hit.codes.some((item) => item?.toUpperCase() === code)
    )
  )
}

export function pickByName<T extends PortCandidate>(
  hits: T[],
  place: { countryCode: string } & Point,
  texts: string[]
): T | null {
  const keys = texts.map(nameKey).filter(Boolean)
  const near = inCountry(hits, place.countryCode).filter(
    (hit) => (kmBetween(place, hit) ?? 0) <= SAME_NAME_KM
  )
  const exact = near.filter((hit) =>
    hit.names.some((name) => keys.includes(nameKey(name)))
  )
  if (exact.length > 0) return best(exact, place)

  return best(
    near.filter((hit) => {
      const full = hit.fullName ? nameKey(hit.fullName) : ""
      return keys.some((key) => full.startsWith(`${key} `))
    }),
    place
  )
}

function inCountry<T extends PortCandidate>(
  hits: T[],
  countryCode: string
): T[] {
  const country = countryCode.toUpperCase()
  return hits.filter((hit) => hit.countryCode.toUpperCase() === country)
}

/** A port the carrier can load at, then the closest. */
function best<T extends PortCandidate>(hits: T[], place: Point = {}): T | null {
  const far = Number.MAX_SAFE_INTEGER
  return (
    [...hits].sort(
      (left, right) =>
        Number(right.preferred) - Number(left.preferred) ||
        (kmBetween(place, left) ?? far) - (kmBetween(place, right) ?? far)
    )[0] ?? null
  )
}
