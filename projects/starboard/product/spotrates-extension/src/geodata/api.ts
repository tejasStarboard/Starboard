export type GeodataLocationHit = {
  id: string
  code: string
  name: string
  displayName: string | null
  city: string | null
  countryCode: string
  countryName: string
  lat: number | null
  lng: number | null
}

const GEODATA_BASE =
  import.meta.env.VITE_GEODATA_SVC_URL ?? "http://127.0.0.1:5311"

export async function searchGeodataLocations(
  q = "",
  limit = 20
): Promise<GeodataLocationHit[]> {
  const params = new URLSearchParams()
  if (q.trim()) params.set("q", q.trim())
  params.set("limit", String(limit))

  const response = await fetch(`${GEODATA_BASE}/locations/search?${params}`)
  if (!response.ok) {
    throw new Error("Could not search ports.")
  }

  const body = (await response.json()) as { hits: GeodataLocationHit[] }
  return body.hits
}

export async function getGeodataLocation(
  code: string
): Promise<GeodataLocationHit | null> {
  const response = await fetch(
    `${GEODATA_BASE}/locations/${encodeURIComponent(code)}`
  )
  if (response.status === 404) return null
  if (!response.ok) {
    throw new Error("Could not search ports.")
  }

  const body = (await response.json()) as { location: GeodataLocationHit }
  return body.location
}

export async function getNearbySeaports(input: {
  lat: number
  lng: number
  countryCode: string
  radiusKm: number
}): Promise<Array<{ location: GeodataLocationHit; distanceKm: number }>> {
  const response = await fetch(`${GEODATA_BASE}/locations/gateways`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...input, kinds: ["seaport"], limit: 50 }),
  })
  if (!response.ok) {
    throw new Error("Could not search ports.")
  }

  const body = (await response.json()) as {
    gateways: Array<{ location: GeodataLocationHit; distanceKm: number }>
  }
  return body.gateways
}
