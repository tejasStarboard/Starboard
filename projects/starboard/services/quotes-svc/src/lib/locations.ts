export type LocationRecord = {
  code: string
  name: string
  country: string
  kind: "seaport" | "airport" | "inland"
}

type GeodataHit = {
  code: string
  name: string
  displayName?: string | null
  countryCode: string
  kinds?: string[]
}

/** Scaffold UN/LOCODE catalog used when geodata-svc is unreachable. */
export const LOCATION_FIXTURES: LocationRecord[] = [
  { code: "CNSHA", name: "Shanghai", country: "CN", kind: "seaport" },
  { code: "CNNGB", name: "Ningbo", country: "CN", kind: "seaport" },
  { code: "CNYTN", name: "Yantian", country: "CN", kind: "seaport" },
  { code: "HKHKG", name: "Hong Kong", country: "HK", kind: "seaport" },
  { code: "SGSIN", name: "Singapore", country: "SG", kind: "seaport" },
  { code: "KRPUS", name: "Busan", country: "KR", kind: "seaport" },
  { code: "JPTYO", name: "Tokyo", country: "JP", kind: "seaport" },
  { code: "JPYOK", name: "Yokohama", country: "JP", kind: "seaport" },
  { code: "TWKHH", name: "Kaohsiung", country: "TW", kind: "seaport" },
  { code: "INNSA", name: "Nhava Sheva", country: "IN", kind: "seaport" },
  { code: "INMAA", name: "Chennai", country: "IN", kind: "seaport" },
  { code: "AEJEA", name: "Jebel Ali", country: "AE", kind: "seaport" },
  { code: "NLRTM", name: "Rotterdam", country: "NL", kind: "seaport" },
  { code: "BEANR", name: "Antwerp", country: "BE", kind: "seaport" },
  { code: "DEHAM", name: "Hamburg", country: "DE", kind: "seaport" },
  { code: "DEBRV", name: "Bremerhaven", country: "DE", kind: "seaport" },
  { code: "GBFXT", name: "Felixstowe", country: "GB", kind: "seaport" },
  { code: "GBLGP", name: "London Gateway", country: "GB", kind: "seaport" },
  { code: "FRLEH", name: "Le Havre", country: "FR", kind: "seaport" },
  { code: "ESALG", name: "Algeciras", country: "ES", kind: "seaport" },
  { code: "ITGOA", name: "Genoa", country: "IT", kind: "seaport" },
  { code: "GRPIR", name: "Piraeus", country: "GR", kind: "seaport" },
  { code: "TRIST", name: "Istanbul", country: "TR", kind: "seaport" },
  { code: "USLAX", name: "Los Angeles", country: "US", kind: "seaport" },
  { code: "USLGB", name: "Long Beach", country: "US", kind: "seaport" },
  { code: "USNYC", name: "New York", country: "US", kind: "seaport" },
  {
    code: "USNYK",
    name: "New York / New Jersey",
    country: "US",
    kind: "seaport",
  },
  { code: "USSAV", name: "Savannah", country: "US", kind: "seaport" },
  { code: "USORF", name: "Norfolk", country: "US", kind: "seaport" },
  { code: "USSEA", name: "Seattle", country: "US", kind: "seaport" },
  { code: "USOAK", name: "Oakland", country: "US", kind: "seaport" },
  { code: "CAVAN", name: "Vancouver", country: "CA", kind: "seaport" },
  { code: "MXZLO", name: "Manzanillo", country: "MX", kind: "seaport" },
  { code: "BRSSZ", name: "Santos", country: "BR", kind: "seaport" },
  { code: "CLSAI", name: "San Antonio", country: "CL", kind: "seaport" },
  { code: "AUSYD", name: "Sydney", country: "AU", kind: "seaport" },
  { code: "AUMEL", name: "Melbourne", country: "AU", kind: "seaport" },
  { code: "NZAKL", name: "Auckland", country: "NZ", kind: "seaport" },
  { code: "ZADUR", name: "Durban", country: "ZA", kind: "seaport" },
  { code: "EGALY", name: "Alexandria", country: "EG", kind: "seaport" },
  { code: "AMS", name: "Amsterdam", country: "NL", kind: "airport" },
  { code: "JFK", name: "New York JFK", country: "US", kind: "airport" },
  { code: "LAX", name: "Los Angeles", country: "US", kind: "airport" },
  { code: "ORD", name: "Chicago O'Hare", country: "US", kind: "airport" },
  { code: "LHR", name: "London Heathrow", country: "GB", kind: "airport" },
  { code: "FRA", name: "Frankfurt", country: "DE", kind: "airport" },
  {
    code: "CDG",
    name: "Paris Charles de Gaulle",
    country: "FR",
    kind: "airport",
  },
  { code: "PVG", name: "Shanghai Pudong", country: "CN", kind: "airport" },
  { code: "HKG", name: "Hong Kong", country: "HK", kind: "airport" },
  { code: "SIN", name: "Singapore Changi", country: "SG", kind: "airport" },
]

function toKind(kinds: string[] | undefined): LocationRecord["kind"] {
  if (kinds?.includes("airport")) return "airport"
  if (kinds?.includes("seaport") || kinds?.includes("inland_water")) {
    return "seaport"
  }
  return "inland"
}

function searchFixtures(
  query: string | null | undefined,
  limit = 20
): LocationRecord[] {
  const q = query?.trim().toLowerCase() ?? ""
  const capped = Math.min(Math.max(limit, 1), 50)
  if (!q) {
    return LOCATION_FIXTURES.slice(0, capped)
  }
  return LOCATION_FIXTURES.filter((location) => {
    return (
      location.code.toLowerCase().includes(q) ||
      location.name.toLowerCase().includes(q) ||
      location.country.toLowerCase() === q
    )
  }).slice(0, capped)
}

export async function searchLocations(
  query: string | null | undefined,
  limit = 20
): Promise<LocationRecord[]> {
  const capped = Math.min(Math.max(limit, 1), 50)
  const base =
    process.env.GEODATA_SVC_SERVICE_URL?.replace(/\/$/, "") ??
    "http://localhost:5311"
  const params = new URLSearchParams()
  if (query?.trim()) params.set("q", query.trim())
  params.set("limit", String(capped))

  try {
    const res = await fetch(`${base}/locations/search?${params}`, {
      headers: { accept: "application/json" },
      signal: AbortSignal.timeout(2500),
    })
    if (!res.ok) return searchFixtures(query, capped)
    const body = (await res.json()) as { hits?: GeodataHit[] }
    const hits = body.hits ?? []
    if (hits.length === 0 && !query?.trim()) {
      return searchFixtures(query, capped)
    }
    return hits.map((hit) => ({
      code: hit.code,
      name: hit.displayName || hit.name,
      country: hit.countryCode,
      kind: toKind(hit.kinds),
    }))
  } catch {
    return searchFixtures(query, capped)
  }
}

export function formatLocationLabel(location: LocationRecord): string {
  return `${location.code} · ${location.name}`
}
