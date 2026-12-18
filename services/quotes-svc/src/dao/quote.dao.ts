export type QuoteListItem = {
  id: string
  orgId: string
  rfqId: string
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
  validTo: Date | null
  primaryServiceType: string | null
  originName: string | null
  originCode: string | null
  destinationName: string | null
  destinationCode: string | null
  totalSellAmount: string | null
  totalBuyAmount: string | null
  createdAt: Date
  updatedAt: Date
  rfqNumber: string
  subject: string | null
}

export type QuoteListFilters = {
  /** Matches quote_number or short_id (case-insensitive). */
  quoteQuery?: string | null
  customer?: string | null
  ownerUserId?: string | null
  mode?: string[] | null
  status?: string[] | null
  companyType?: string[] | null
  createdFrom?: Date | null
  createdTo?: Date | null
  origin?: string | null
  destination?: string | null
  pol?: string | null
  pod?: string | null
  expiringFrom?: Date | null
  expiringTo?: Date | null
  limit?: number
  offset?: number
}

export type QuoteListResult = {
  items: QuoteListItem[]
  total: number
  limit: number
  offset: number
  /** Counts by status for the same filters excluding `status`. */
  statusCounts: Record<string, number>
}

export type QuoteOwnerOption = {
  id: string
  name: string
  email: string
}

export type ChargeLineRecord = {
  id: string
  quoteId: string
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
  marginMode: string | null
  marginValue: string | null
  marginSource: string | null
  pricingTierId: string | null
  sourceChargeId: string | null
}

export type CargoRecord = {
  id: string
  laneId: string
  cargoType: string | null
  containerType: string | null
  pieces: number | null
  weightKg: string | null
  volumeCbm: string | null
  chargeableWeightKg: string | null
  isHazmat: boolean
  notes: string | null
}

export type LegFclRecord = {
  containerType: string | null
  containerQty: number | null
  freeDays: number | null
  demurrageNotes: string | null
}

export type LegAirRecord = {
  airlineCode: string | null
  flightNumber: string | null
  chargeableWeightKg: string | null
  volumeWeightKg: string | null
  uldType: string | null
}

export type LegCartageRecord = {
  vehicleType: string | null
  waitingHours: string | null
  distanceKm: string | null
  pickupWindow: string | null
}

export type LegRecord = {
  id: string
  laneId: string
  sortOrder: number
  serviceType: string | null
  inScope: boolean
  scopeReason: string | null
  originName: string | null
  originCode: string | null
  originCountry: string | null
  destinationName: string | null
  destinationCode: string | null
  destinationCountry: string | null
  carrierNameSnapshot: string | null
  vendorNameSnapshot: string | null
  vendorCompanyId: string | null
  sourceRateId: string | null
  transitDaysMin: number | null
  transitDaysMax: number | null
  fcl: LegFclRecord | null
  air: LegAirRecord | null
  cartage: LegCartageRecord | null
}

export type LaneRecord = {
  id: string
  quoteId: string
  sortOrder: number
  primaryServiceType: string | null
  originName: string | null
  originCode: string | null
  originCountry: string | null
  originViaName: string | null
  originViaCode: string | null
  originViaCountry: string | null
  destinationName: string | null
  destinationCode: string | null
  destinationCountry: string | null
  destinationViaName: string | null
  destinationViaCode: string | null
  destinationViaCountry: string | null
  totalSellAmount: string | null
  totalBuyAmount: string | null
}

export type QuoteHeader = {
  id: string
  orgId: string
  rfqId: string
  quoteNumber: string
  shortId: string
  status: string
  version: number
  displayCurrency: string
  incoterm: string | null
  commodity: string | null
  validFrom: Date | null
  validTo: Date | null
  customerCompanyId: string | null
  customerNameSnapshot: string | null
  customerEmailSnapshot: string | null
  customerCompanyType: string | null
  labels: string[]
  totalSellAmount: string | null
  totalBuyAmount: string | null
  totalsAsOfVersion: number | null
  pricingTierId: string | null
  pricingTierNameSnapshot: string | null
  outcomeReason: string | null
  ownerUserId: string | null
  supersedesQuoteId: string | null
  sentAt: Date | null
  wonAt: Date | null
  lostAt: Date | null
  expiredAt: Date | null
  createdAt: Date
  updatedAt: Date
}

export type RfqRecord = {
  id: string
  orgId: string
  rfqNumber: string
  source: string
  subject: string | null
  customerCompanyId: string | null
  customerNameSnapshot: string | null
  customerEmailSnapshot: string | null
  currentQuoteId: string | null
}

export type QuoteDetail = {
  quote: QuoteHeader
  rfq: RfqRecord
  lanes: Array<
    LaneRecord & {
      cargos: CargoRecord[]
      legs: Array<LegRecord & { chargeLines: ChargeLineRecord[] }>
    }
  >
  chargeLines: ChargeLineRecord[]
}

export type CreateDraftInput = {
  orgId: string
  userId: string
  subject?: string | null
  source?: string
  customerCompanyId?: string | null
  customerNameSnapshot?: string | null
  customerEmailSnapshot?: string | null
  displayCurrency?: string
  incoterm?: string | null
}

export type ChargeLineWrite = {
  sortOrder: number
  code?: string | null
  name: string
  kind?: string
  currency: string
  buyAmount?: string | null
  sellAmount?: string | null
  quantity?: string | null
  unit?: string | null
  calcMethod?: string
  isBaseFreight?: boolean
  includedInTotal?: boolean
  marginMode?: string | null
  marginValue?: string | null
  marginSource?: string | null
  pricingTierId?: string | null
  sourceChargeId?: string | null
}

export type CargoWrite = {
  cargoType?: string | null
  containerType?: string | null
  pieces?: number | null
  weightKg?: string | null
  volumeCbm?: string | null
  chargeableWeightKg?: string | null
  isHazmat?: boolean
  notes?: string | null
}

export type LegFclWrite = {
  containerType?: string | null
  containerQty?: number | null
  freeDays?: number | null
  demurrageNotes?: string | null
}

export type LegAirWrite = {
  airlineCode?: string | null
  flightNumber?: string | null
  chargeableWeightKg?: string | null
  volumeWeightKg?: string | null
  uldType?: string | null
}

export type LegCartageWrite = {
  vehicleType?: string | null
  waitingHours?: string | null
  distanceKm?: string | null
  pickupWindow?: string | null
}

export type LegWrite = {
  sortOrder: number
  serviceType?: string | null
  inScope?: boolean
  scopeReason?: string | null
  originName?: string | null
  originCode?: string | null
  originCountry?: string | null
  destinationName?: string | null
  destinationCode?: string | null
  destinationCountry?: string | null
  carrierNameSnapshot?: string | null
  vendorNameSnapshot?: string | null
  vendorCompanyId?: string | null
  sourceRateId?: string | null
  transitDaysMin?: number | null
  transitDaysMax?: number | null
  chargeLines: ChargeLineWrite[]
  fcl?: LegFclWrite | null
  air?: LegAirWrite | null
  cartage?: LegCartageWrite | null
}

export type LaneWrite = {
  sortOrder: number
  primaryServiceType?: string | null
  originName?: string | null
  originCode?: string | null
  originCountry?: string | null
  originViaName?: string | null
  originViaCode?: string | null
  originViaCountry?: string | null
  destinationName?: string | null
  destinationCode?: string | null
  destinationCountry?: string | null
  destinationViaName?: string | null
  destinationViaCode?: string | null
  destinationViaCountry?: string | null
  cargos: CargoWrite[]
  legs: LegWrite[]
}

export type SaveDraftInput = {
  orgId: string
  quoteId: string
  subject?: string | null
  incoterm?: string | null
  commodity?: string | null
  displayCurrency?: string
  validFrom?: Date | string | null
  validTo?: Date | string | null
  customerCompanyId?: string | null
  customerNameSnapshot?: string | null
  customerEmailSnapshot?: string | null
  customerCompanyType?: string | null
  labels?: string[]
  lanes: LaneWrite[]
  chargeLines: ChargeLineWrite[]
  totalSellAmount: string
  totalBuyAmount: string
}

export type SendQuoteInput = {
  orgId: string
  quoteId: string
  actorUserId: string
}

export type SetOutcomeInput = {
  orgId: string
  quoteId: string
  status: "won" | "loss" | "expired"
  reason?: string | null
}

export type SetStatusInput = {
  orgId: string
  quoteId: string
  status: string
  actorUserId?: string | null
}

export type SetOwnerInput = {
  orgId: string
  quoteId: string
  ownerUserId: string | null
  actorUserId?: string | null
}

export type ApplyPricingTierInput = {
  orgId: string
  quoteId: string
  pricingTierId: string | null
  pricingTierName: string | null
  marginMode: string
  marginValue: string
  minMarginPct: string | null
  maxMarginPct: string | null
  actorUserId?: string | null
}

export type ReviseQuoteInput = {
  orgId: string
  quoteId: string
  actorUserId: string
}

export type QuoteEventRecord = {
  id: string
  orgId: string
  quoteId: string
  type: string
  actorUserId: string | null
  payload: Record<string, unknown> | null
  createdAt: Date
}

export type BookingRequestLineRecord = {
  id: string
  bookingRequestId: string
  chargeLineId: string | null
  nameSnapshot: string | null
  sellAmountSnapshot: string | null
  currencySnapshot: string | null
}

export type BookingRequestRecord = {
  id: string
  orgId: string
  quoteId: string
  quoteSendId: string | null
  channel: string
  status: string
  notes: string | null
  createdByUserId: string | null
  createdAt: Date
  updatedAt: Date
  lines: BookingRequestLineRecord[]
}

export type CreateBookingRequestInput = {
  orgId: string
  quoteId: string
  actorUserId: string
  channel: string
  notes?: string | null
  chargeLineIds?: string[]
}

export type ApplyOfferInput = {
  orgId: string
  quoteId: string
  actorUserId?: string | null
  source: "rate" | "network"
  sourceRateId: string
  carrierName?: string | null
  vendorName?: string | null
  originName?: string | null
  destinationName?: string | null
  transitDaysMin?: number | null
  transitDaysMax?: number | null
  chargeLines: ChargeLineWrite[]
}

export type ExportPdfResult = {
  quoteId: string
  quoteSendId: string | null
  storageKey: string
  jobId: string | null
}

export interface QuoteDao {
  listByOrg(orgId: string, filters?: QuoteListFilters): Promise<QuoteListResult>
  listOwners(orgId: string): Promise<QuoteOwnerOption[]>
  getDetail(orgId: string, quoteId: string): Promise<QuoteDetail | null>
  createDraft(input: CreateDraftInput): Promise<QuoteDetail>
  saveDraft(input: SaveDraftInput): Promise<QuoteDetail>
  send(input: SendQuoteInput): Promise<QuoteDetail>
  setOutcome(input: SetOutcomeInput): Promise<QuoteDetail>
  setStatus(input: SetStatusInput): Promise<QuoteDetail>
  setOwner(input: SetOwnerInput): Promise<QuoteDetail>
  applyPricingTier(input: ApplyPricingTierInput): Promise<QuoteDetail>
  revise(input: ReviseQuoteInput): Promise<QuoteDetail>
  listEvents(orgId: string, quoteId: string): Promise<QuoteEventRecord[]>
  createBookingRequest(
    input: CreateBookingRequestInput
  ): Promise<BookingRequestRecord>
  listBookingRequests(
    orgId: string,
    quoteId: string
  ): Promise<BookingRequestRecord[]>
  getLatestQuoteSend(
    orgId: string,
    quoteId: string
  ): Promise<{ id: string; pdfStorageKey: string | null } | null>
  setPdfStorageKey(input: {
    orgId: string
    quoteId: string
    quoteSendId: string
    storageKey: string
  }): Promise<{ quoteSendId: string }>
}
