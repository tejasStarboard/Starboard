import { apiRequest } from "@workspace/api-client"

export type GeodataLocationHit = {
  id: string
  code: string
  name: string
  displayName: string | null
  countryCode: string
  countryName: string
}

export async function searchGeodataLocations(q = "", limit = 20) {
  const params = new URLSearchParams()
  if (q.trim()) params.set("q", q.trim())
  params.set("limit", String(limit))
  const body = await apiRequest<{ hits: GeodataLocationHit[] }>(
    `/api/v1/geodata/locations/search?${params}`
  )
  return body.hits
}

export async function getGeodataLocation(code: string) {
  try {
    const body = await apiRequest<{ location: GeodataLocationHit }>(
      `/api/v1/geodata/locations/${encodeURIComponent(code)}`
    )
    return body.location
  } catch {
    return null
  }
}

export async function resolveLaneEndpoint(value: string | null | undefined) {
  const raw = value?.trim() ?? ""
  if (!raw) {
    return { value: "", code: null, name: null, countryCode: null }
  }
  if (/^[A-Za-z]{2}[A-Za-z0-9]{3}$/.test(raw)) {
    const byCode = await getGeodataLocation(raw)
    if (byCode) {
      return {
        value: raw,
        code: byCode.code,
        name: byCode.name,
        countryCode: byCode.countryCode,
      }
    }
  }
  const hits = await searchGeodataLocations(raw, 5)
  const match =
    hits.find(
      (hit) =>
        hit.code.toLowerCase() === raw.toLowerCase() ||
        hit.name.toLowerCase() === raw.toLowerCase()
    ) ?? hits[0]
  return {
    value: raw,
    code: match?.code ?? raw,
    name: match?.name ?? raw,
    countryCode: match?.countryCode ?? null,
  }
}
