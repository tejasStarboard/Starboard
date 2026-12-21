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
