import {
  searchGeodataLocations,
  toQuoteLocationKind,
} from "./geodata-api"

export type QuoteListItem = {
  id: string
  quoteNumber: string
  shortId: string
  status: string
  version: number
  displayCurrency: string
  customerNameSnapshot: string | null
  customerCompanyType: string | null
  labels: string[]
  ownerUserId: string | null
  ownerName: string | null
  source: string
  validTo: string | null
  primaryServiceType: string | null
  originName: string | null
  originCode: string | null
  destinationName: string | null
  destinationCode: string | null
  totalSellAmount: string | null
  totalBuyAmount: string | null
  createdAt: string
  updatedAt: string
  rfqNumber: string
  subject: string | null
}

export type QuoteListFilters = {
  q?: string
  customer?: string
  ownerUserId?: string
  mode?: string[]
  status?: string[]
  companyType?: string[]
  createdFrom?: string
  createdTo?: string
  origin?: string
  destination?: string
  pol?: string
  pod?: string
  expiringFrom?: string
  expiringTo?: string
  limit?: number
  offset?: number
}

export type LocationRecord = {
  code: string
  name: string
  country: string
  kind: "seaport" | "airport" | "inland"
}

export type LocationOption = {
  value: string
  label: string
  code: string
  name: string
}

export type QuoteOwnerOption = {
  id: string
  name: string
  email: string
}

export type QuoteListResponse = {
  items: QuoteListItem[]
  total: number
  limit: number
  offset: number
  statusCounts: Record<string, number>
  owners: QuoteOwnerOption[]
}

export type ChargeLine = {
  id: string
  legId: string | null
  sortOrder: number
  code: string | null
  name: string
  kind: string
  currency: string
  buyAmount: string | null
  sellAmount: string | null
  quantity: string | null
  unit: string | null
  calcMethod: string
  isBaseFreight: boolean
  includedInTotal: boolean
}

export type Cargo = {
  id: string
  cargoType: string | null
  containerType: string | null
  pieces: number | null
  weightKg: string | null
  volumeCbm: string | null
  isHazmat: boolean
  notes: string | null
}

export type LegModeFcl = {
  containerType: string | null
  containerQty: number | null
  freeDays: number | null
  demurrageNotes: string | null
}

export type LegModeAir = {
  airlineCode: string | null
  flightNumber: string | null
  chargeableWeightKg: string | null
  volumeWeightKg: string | null
  uldType: string | null
}

export type LegModeCartage = {
  vehicleType: string | null
  waitingHours: string | null
  distanceKm: string | null
  pickupWindow: string | null
}

export type Leg = {
  id: string
  sortOrder: number
  serviceType: string | null
  inScope: boolean
  scopeReason: string | null
  originName: string | null
  originCode: string | null
  destinationName: string | null
  destinationCode: string | null
  carrierNameSnapshot: string | null
  chargeLines: ChargeLine[]
  fcl: LegModeFcl | null
  air: LegModeAir | null
  cartage: LegModeCartage | null
}

export type Lane = {
  id: string
  sortOrder: number
  primaryServiceType: string | null
  originName: string | null
  originCode: string | null
  originViaName?: string | null
  originViaCode?: string | null
  destinationName: string | null
  destinationCode: string | null
  destinationViaName?: string | null
  destinationViaCode?: string | null
  cargos: Cargo[]
  legs: Leg[]
}

export type QuoteDetail = {
  quote: {
    id: string
    quoteNumber: string
    shortId: string
    status: string
    version: number
    displayCurrency: string
    incoterm: string | null
    commodity: string | null
    validFrom: string | null
    validTo: string | null
    customerNameSnapshot: string | null
    customerEmailSnapshot: string | null
    customerCompanyType: string | null
    labels: string[]
    ownerUserId?: string | null
    totalSellAmount: string | null
    totalBuyAmount: string | null
    pricingTierId: string | null
    pricingTierNameSnapshot: string | null
    outcomeReason: string | null
    supersedesQuoteId: string | null
    updatedAt: string
  }
  rfq: {
    id: string
    rfqNumber: string
    subject: string | null
  }
  lanes: Lane[]
  chargeLines: ChargeLine[]
}

async function parseJson<T>(res: Response): Promise<T> {
  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as {
      message?: string
      error?: string
    } | null
    throw new Error(
      body?.message ?? body?.error ?? `Request failed (${res.status})`
    )
  }
  return (await res.json()) as T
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
  const res = await fetch(`/api/v1/quotes/quotes?${toQuery(filters)}`, {
    credentials: "include",
  })
  return parseJson<QuoteListResponse>(res)
}

export async function searchLocations(
  q = "",
  limit = 20
): Promise<LocationRecord[]> {
  try {
    const hits = await searchGeodataLocations(q, limit)
    return hits.map((hit) => ({
      code: hit.code,
      name: hit.displayName || hit.name,
      country: hit.countryCode,
      kind: toQuoteLocationKind(hit.kinds),
    }))
  } catch {
    // Fallback to quotes-svc fixture catalog if geodata is down.
    const params = new URLSearchParams()
    if (q.trim()) params.set("q", q.trim())
    params.set("limit", String(limit))
    const res = await fetch(`/api/v1/quotes/locations?${params}`, {
      credentials: "include",
    })
    const body = await parseJson<{ items: LocationRecord[] }>(res)
    return body.items
  }
}

export async function createQuote(input?: {
  subject?: string
  customerNameSnapshot?: string
  incoterm?: string
}): Promise<QuoteDetail> {
  const res = await fetch("/api/v1/quotes/quotes", {
    method: "POST",
    credentials: "include",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(input ?? {}),
  })
  return parseJson<QuoteDetail>(res)
}

export async function getQuote(id: string): Promise<QuoteDetail> {
  const res = await fetch(`/api/v1/quotes/quotes/${id}`, {
    credentials: "include",
  })
  return parseJson<QuoteDetail>(res)
}

export async function saveQuote(
  id: string,
  body: Record<string, unknown>
): Promise<QuoteDetail> {
  const res = await fetch(`/api/v1/quotes/quotes/${id}`, {
    method: "PUT",
    credentials: "include",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  })
  return parseJson<QuoteDetail>(res)
}

export async function sendQuote(id: string): Promise<QuoteDetail> {
  const res = await fetch(`/api/v1/quotes/quotes/${id}/send`, {
    method: "POST",
    credentials: "include",
  })
  return parseJson<QuoteDetail>(res)
}

export async function setQuoteOutcome(
  id: string,
  status: "won" | "loss" | "expired",
  reason?: string
): Promise<QuoteDetail> {
  const res = await fetch(`/api/v1/quotes/quotes/${id}/outcome`, {
    method: "POST",
    credentials: "include",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ status, reason: reason ?? null }),
  })
  return parseJson<QuoteDetail>(res)
}

export async function updateQuoteStatus(
  id: string,
  status: string
): Promise<QuoteDetail> {
  const res = await fetch(`/api/v1/quotes/quotes/${id}/status`, {
    method: "POST",
    credentials: "include",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ status }),
  })
  return parseJson<QuoteDetail>(res)
}

export async function updateQuoteOwner(
  id: string,
  ownerUserId: string | null
): Promise<QuoteDetail> {
  const res = await fetch(`/api/v1/quotes/quotes/${id}/owner`, {
    method: "POST",
    credentials: "include",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ ownerUserId }),
  })
  return parseJson<QuoteDetail>(res)
}

export type PricingTier = {
  id: string
  name: string
  isGlobalDefault: boolean
  marginMode: string
  marginValue: string
  minMarginPct: string | null
  maxMarginPct: string | null
  currency: string
}

export async function listPricingTiers(): Promise<PricingTier[]> {
  const res = await fetch("/api/v1/quotes/pricing-tiers", {
    credentials: "include",
  })
  const body = await parseJson<{ items: PricingTier[] }>(res)
  return body.items
}

export async function createPricingTier(input: {
  name: string
  marginMode?: "percentage" | "amount"
  marginValue: number | string
  isGlobalDefault?: boolean
  minMarginPct?: number | null
  maxMarginPct?: number | null
}): Promise<PricingTier> {
  const res = await fetch("/api/v1/quotes/pricing-tiers", {
    method: "POST",
    credentials: "include",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(input),
  })
  return parseJson<PricingTier>(res)
}

export async function applyPricingTier(
  quoteId: string,
  pricingTierId?: string | null
): Promise<QuoteDetail> {
  const res = await fetch(
    `/api/v1/quotes/quotes/${quoteId}/apply-pricing-tier`,
    {
      method: "POST",
      credentials: "include",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ pricingTierId: pricingTierId ?? null }),
    }
  )
  return parseJson<QuoteDetail>(res)
}

export async function reviseQuote(id: string): Promise<QuoteDetail> {
  const res = await fetch(`/api/v1/quotes/quotes/${id}/revise`, {
    method: "POST",
    credentials: "include",
  })
  return parseJson<QuoteDetail>(res)
}

export type QuoteEvent = {
  id: string
  type: string
  actorUserId: string | null
  payload: Record<string, unknown> | null
  createdAt: string
}

export async function listQuoteEvents(id: string): Promise<QuoteEvent[]> {
  const res = await fetch(`/api/v1/quotes/quotes/${id}/events`, {
    credentials: "include",
  })
  const body = await parseJson<{ items: QuoteEvent[] }>(res)
  return body.items
}

export type BookingRequest = {
  id: string
  channel: string
  status: string
  notes: string | null
  createdAt: string
  lines: Array<{
    id: string
    nameSnapshot: string | null
    sellAmountSnapshot: string | null
    currencySnapshot: string | null
  }>
}

export async function createBookingRequest(
  quoteId: string,
  input?: { channel?: string; notes?: string }
): Promise<BookingRequest> {
  const res = await fetch(`/api/v1/quotes/quotes/${quoteId}/booking-requests`, {
    method: "POST",
    credentials: "include",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(input ?? { channel: "manual" }),
  })
  return parseJson<BookingRequest>(res)
}

export async function listBookingRequests(
  quoteId: string
): Promise<BookingRequest[]> {
  const res = await fetch(`/api/v1/quotes/quotes/${quoteId}/booking-requests`, {
    credentials: "include",
  })
  const body = await parseJson<{ items: BookingRequest[] }>(res)
  return body.items
}

export type RateOffer = {
  id: string
  source: "rate" | "network"
  carrierName: string | null
  vendorName: string | null
  origin: string | null
  destination: string | null
  currency: string
  buyAmount: number | string
  transitDaysMin?: number | null
  transitDaysMax?: number | null
  chargeLines: Array<{
    name: string
    kind?: string
    code?: string | null
    currency: string
    buyAmount: number | string
    sellAmount?: number | string | null
    quantity?: number | string | null
    unit?: string | null
    isBaseFreight?: boolean
    sourceChargeId?: string | null
  }>
}

export async function searchRates(input?: {
  origin?: string
  destination?: string
}): Promise<RateOffer[]> {
  const res = await fetch("/api/v1/rate-management/rates/search", {
    method: "POST",
    credentials: "include",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(input ?? {}),
  })
  const body = await parseJson<{ items: RateOffer[] }>(res)
  return body.items
}

export async function searchNetworkOffers(input?: {
  origin?: string
  destination?: string
}): Promise<RateOffer[]> {
  const res = await fetch("/api/v1/network/offers/search", {
    method: "POST",
    credentials: "include",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(input ?? {}),
  })
  const body = await parseJson<{ items: RateOffer[] }>(res)
  return body.items
}

export async function applyOffer(
  quoteId: string,
  offer: RateOffer
): Promise<QuoteDetail> {
  const res = await fetch(`/api/v1/quotes/quotes/${quoteId}/apply-offer`, {
    method: "POST",
    credentials: "include",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      source: offer.source,
      sourceRateId: offer.id,
      carrierName: offer.carrierName,
      vendorName: offer.vendorName,
      originName: offer.origin,
      destinationName: offer.destination,
      transitDaysMin: offer.transitDaysMin ?? null,
      transitDaysMax: offer.transitDaysMax ?? null,
      chargeLines: offer.chargeLines,
    }),
  })
  return parseJson<QuoteDetail>(res)
}

export type ExportPdfResult = {
  quoteId: string
  quoteSendId: string | null
  storageKey: string
  jobId: string | null
}

export async function exportQuotePdf(
  quoteId: string
): Promise<ExportPdfResult> {
  const res = await fetch(`/api/v1/quotes/quotes/${quoteId}/export-pdf`, {
    method: "POST",
    credentials: "include",
  })
  return parseJson<ExportPdfResult>(res)
}
