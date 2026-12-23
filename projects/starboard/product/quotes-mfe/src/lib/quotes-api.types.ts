import type { FxRateTable } from "@workspace/fx"
import type { SpotRate } from "@workspace/quotes/spot-link"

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

export type QuoteMeta = {
  owners: QuoteOwnerOption[]
  customers: string[]
  labels: string[]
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
  containerType?: string | null
  fromRate?: boolean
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
  vendorNameSnapshot: string | null
  vendorCompanyId: string | null
  transitDaysMin: number | null
  transitDaysMax: number | null
  rateOptionLabel: string | null
  rateOptionKind: string | null
  sourceRateId?: string | null
  isRateAlternative: boolean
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
  originCountry?: string | null
  originViaName?: string | null
  originViaCode?: string | null
  destinationName: string | null
  destinationCode: string | null
  destinationCountry?: string | null
  destinationViaName?: string | null
  destinationViaCode?: string | null
  cargos: Cargo[]
  legs: Leg[]
}

export type QuoteDetail = {
  quote: {
    /** Exchange rates the saved totals were calculated with. */
    fxRates?: FxRateTable | null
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
    customerCompanyId: string | null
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
    createdAt?: string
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

export type QuoteEvent = {
  id: string
  type: string
  actorUserId: string | null
  payload: Record<string, unknown> | null
  createdAt: string
}

export type QuoteHistoryItem = {
  id: string
  type: string
  actorUserId: string | null
  payload: Record<string, unknown> | null
  createdAt: string
  canRestore: boolean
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
    containerType?: string | null
  }>
  /** Set for a sailing the browser extension just read from a carrier. */
  live?: SpotRate & { total: number | null }
}

export type ExportPdfResult = {
  quoteId: string
  quoteSendId: string | null
  storageKey: string
  jobId: string | null
}
