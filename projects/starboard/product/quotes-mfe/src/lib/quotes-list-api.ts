import { apiRequest } from "@workspace/api-client"

import {
  getGeodataLocation,
  searchGeodataLocations,
  toQuoteLocationKind,
  type GeodataLocationHit,
} from "./geodata-api"
import type {
  LocationRecord,
  QuoteDetail,
  QuoteListFilters,
  QuoteListResponse,
} from "./quotes-api.types"

function toLocationRecord(hit: GeodataLocationHit): LocationRecord {
  return {
    code: hit.code,
    name: hit.displayName || hit.name,
    country: hit.countryCode,
    kind: toQuoteLocationKind(hit.kinds),
  }
}

function toQuery(filters: QuoteListFilters): string {
  const params = new URLSearchParams()
  params.set("limit", String(filters.limit ?? 20))
  params.set("offset", String(filters.offset ?? 0))
  for (const [key, value] of Object.entries(filters)) {
    if (key === "limit" || key === "offset") continue
    if (Array.isArray(value)) {
      const joined = value
        .map((item) => item.trim())
        .filter(Boolean)
        .join(",")
      if (joined) params.set(key, joined)
      continue
    }
    if (typeof value === "string" && value.trim()) {
      params.set(key, value.trim())
    }
    if (typeof value === "number" && Number.isFinite(value)) {
      params.set(key, String(value))
    }
  }
  return params.toString()
}

export async function listQuotes(
  filters: QuoteListFilters = {}
): Promise<QuoteListResponse> {
  return apiRequest<QuoteListResponse>(
    `/api/v1/quotes/quotes?${toQuery(filters)}`
  )
}

export async function searchQuoteCustomers(
  q = "",
  limit?: number
): Promise<string[]> {
  const params = new URLSearchParams()
  if (q.trim()) params.set("q", q.trim())
  if (limit != null) params.set("limit", String(limit))
  const query = params.toString()
  const body = await apiRequest<{ items: string[] }>(
    `/api/v1/quotes/customers${query ? `?${query}` : ""}`
  )
  return body.items
}

export async function searchLocations(
  q = "",
  limit = 20
): Promise<LocationRecord[]> {
  try {
    const hits = await searchGeodataLocations(q, limit)
    return hits.map(toLocationRecord)
  } catch {
    const params = new URLSearchParams()
    if (q.trim()) params.set("q", q.trim())
    params.set("limit", String(limit))
    const body = await apiRequest<{ items: LocationRecord[] }>(
      `/api/v1/quotes/locations?${params}`
    )
    return body.items
  }
}

export async function getLocationByCode(
  code: string
): Promise<LocationRecord | null> {
  if (/^[A-Za-z]{2}[A-Za-z0-9]{3}$/.test(code.trim())) {
    try {
      const hit = await getGeodataLocation(code)
      if (hit) return toLocationRecord(hit)
    } catch {
      // Fall through to quotes location search.
    }
  }
  const locations = await searchLocations(code, 5)
  return (
    locations.find((location) => location.code === code) ?? locations[0] ?? null
  )
}

export async function createQuote(input?: {
  subject?: string
  customerNameSnapshot?: string
  incoterm?: string
}): Promise<QuoteDetail> {
  return apiRequest<QuoteDetail>("/api/v1/quotes/quotes", {
    method: "POST",
    body: JSON.stringify(input ?? {}),
  })
}

export async function updateQuoteStatus(
  id: string,
  status: string
): Promise<QuoteDetail> {
  return apiRequest<QuoteDetail>(`/api/v1/quotes/quotes/${id}/status`, {
    method: "POST",
    body: JSON.stringify({ status }),
  })
}

export async function updateQuoteOwner(
  id: string,
  ownerUserId: string | null
): Promise<QuoteDetail> {
  return apiRequest<QuoteDetail>(`/api/v1/quotes/quotes/${id}/owner`, {
    method: "POST",
    body: JSON.stringify({ ownerUserId }),
  })
}
