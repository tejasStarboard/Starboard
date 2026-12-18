import type { JobsPort } from "@workspace/jobs"
import {
  DEFAULT_MARGIN_PCT,
  parseNumeric,
  quoteStatusCapabilities,
  sumChargeLines,
  toNumericString,
  type ChargeLineInput,
} from "@workspace/quotes"
import type { StoragePort } from "@workspace/storage"

import type {
  ApplyOfferInput,
  ApplyPricingTierInput,
  BookingRequestRecord,
  ChargeLineWrite,
  CreateBookingRequestInput,
  CreateDraftInput,
  ExportPdfResult,
  LaneWrite,
  QuoteDao,
  QuoteDetail,
  QuoteEventRecord,
  QuoteListFilters,
  QuoteListResult,
  QuoteOwnerOption,
  ReviseQuoteInput,
  SaveDraftInput,
  SendQuoteInput,
  SetOutcomeInput,
} from "../dao/quote.dao"
import type { PricingTierDao } from "../dao/pricing-tier.dao"
import {
  QuoteInvalidTransitionError,
  QuoteNotEditableError,
  QuoteNotFoundError,
} from "../dao/drizzle-quote.dao"

export const QUOTE_PDF_JOB = "quote.pdf"

/** Minimal valid-ish PDF stub for scaffold export. */
const STUB_PDF_BYTES = new TextEncoder().encode(
  "%PDF-1.1\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF\n"
)

function detailToLaneWrites(detail: QuoteDetail): LaneWrite[] {
  return detail.lanes.map((lane) => ({
    sortOrder: lane.sortOrder,
    primaryServiceType: lane.primaryServiceType,
    originName: lane.originName,
    originCode: lane.originCode,
    originCountry: lane.originCountry,
    originViaName: lane.originViaName,
    originViaCode: lane.originViaCode,
    originViaCountry: lane.originViaCountry,
    destinationName: lane.destinationName,
    destinationCode: lane.destinationCode,
    destinationCountry: lane.destinationCountry,
    destinationViaName: lane.destinationViaName,
    destinationViaCode: lane.destinationViaCode,
    destinationViaCountry: lane.destinationViaCountry,
    cargos: lane.cargos.map((cargo) => ({
      cargoType: cargo.cargoType,
      containerType: cargo.containerType,
      pieces: cargo.pieces,
      weightKg: cargo.weightKg,
      volumeCbm: cargo.volumeCbm,
      chargeableWeightKg: cargo.chargeableWeightKg,
      isHazmat: cargo.isHazmat,
      notes: cargo.notes,
    })),
    legs: lane.legs.map((leg) => ({
      sortOrder: leg.sortOrder,
      serviceType: leg.serviceType,
      inScope: leg.inScope,
      scopeReason: leg.scopeReason,
      originName: leg.originName,
      originCode: leg.originCode,
      originCountry: leg.originCountry,
      destinationName: leg.destinationName,
      destinationCode: leg.destinationCode,
      destinationCountry: leg.destinationCountry,
      carrierNameSnapshot: leg.carrierNameSnapshot,
      vendorNameSnapshot: leg.vendorNameSnapshot,
      vendorCompanyId: leg.vendorCompanyId,
      sourceRateId: leg.sourceRateId,
      transitDaysMin: leg.transitDaysMin,
      transitDaysMax: leg.transitDaysMax,
      fcl: leg.fcl,
      air: leg.air,
      cartage: leg.cartage,
      chargeLines: leg.chargeLines.map((line): ChargeLineWrite => ({
        sortOrder: line.sortOrder,
        code: line.code,
        name: line.name,
        kind: line.kind,
        currency: line.currency,
        buyAmount: line.buyAmount,
        sellAmount: line.sellAmount,
        quantity: line.quantity,
        unit: line.unit,
        calcMethod: line.calcMethod,
        isBaseFreight: line.isBaseFreight,
        includedInTotal: line.includedInTotal,
        marginMode: line.marginMode,
        marginValue: line.marginValue,
        marginSource: line.marginSource,
        pricingTierId: line.pricingTierId,
        sourceChargeId: line.sourceChargeId,
      })),
    })),
  }))
}

function detailToQuoteLevelCharges(detail: QuoteDetail): ChargeLineWrite[] {
  return detail.chargeLines.map((line) => ({
    sortOrder: line.sortOrder,
    code: line.code,
    name: line.name,
    kind: line.kind,
    currency: line.currency,
    buyAmount: line.buyAmount,
    sellAmount: line.sellAmount,
    quantity: line.quantity,
    unit: line.unit,
    calcMethod: line.calcMethod,
    isBaseFreight: line.isBaseFreight,
    includedInTotal: line.includedInTotal,
    marginMode: line.marginMode,
    marginValue: line.marginValue,
    marginSource: line.marginSource,
    pricingTierId: line.pricingTierId,
    sourceChargeId: line.sourceChargeId,
  }))
}

export class QuoteServiceError extends Error {
  constructor(
    readonly code: "not_found" | "not_editable" | "invalid",
    message: string
  ) {
    super(message)
    this.name = "QuoteServiceError"
  }
}

function rethrowDao(err: unknown): never {
  if (err instanceof QuoteNotFoundError) {
    throw new QuoteServiceError("not_found", "Quote not found")
  }
  if (err instanceof QuoteNotEditableError) {
    throw new QuoteServiceError(
      "not_editable",
      `Quote status ${err.status} is not editable`
    )
  }
  if (err instanceof QuoteInvalidTransitionError) {
    throw new QuoteServiceError(
      "invalid",
      `Cannot move quote from ${err.from} to ${err.to}`
    )
  }
  throw err
}

export type QuoteServicePorts = {
  jobs?: JobsPort | null
  storage?: StoragePort | null
  /** When true (default for memory jobs), write stub PDF in-process. */
  runPdfInline?: boolean
}

export class QuoteService {
  constructor(
    private readonly dao: QuoteDao,
    private readonly pricingTiers?: PricingTierDao,
    private readonly ports: QuoteServicePorts = {}
  ) {}

  list(
    orgId: string,
    filters: QuoteListFilters = {}
  ): Promise<QuoteListResult> {
    return this.dao.listByOrg(orgId, {
      ...filters,
      limit: Math.min(Math.max(filters.limit ?? 20, 1), 100),
      offset: Math.max(filters.offset ?? 0, 0),
    })
  }

  listOwners(orgId: string): Promise<QuoteOwnerOption[]> {
    return this.dao.listOwners(orgId)
  }

  async get(orgId: string, quoteId: string): Promise<QuoteDetail> {
    const detail = await this.dao.getDetail(orgId, quoteId)
    if (!detail) {
      throw new QuoteServiceError("not_found", "Quote not found")
    }
    return detail
  }

  createDraft(input: CreateDraftInput): Promise<QuoteDetail> {
    return this.dao.createDraft(input)
  }

  async saveDraft(
    input: Omit<SaveDraftInput, "totalSellAmount" | "totalBuyAmount">
  ): Promise<QuoteDetail> {
    const chargeInputs: ChargeLineInput[] = []

    for (const lane of input.lanes) {
      for (const leg of lane.legs) {
        for (const line of leg.chargeLines) {
          chargeInputs.push({
            currency: line.currency,
            buyAmount: parseNumeric(line.buyAmount),
            sellAmount: parseNumeric(line.sellAmount),
            quantity: parseNumeric(line.quantity),
            calcMethod: line.calcMethod ?? "flat",
            includedInTotal: line.includedInTotal ?? true,
          })
        }
      }
    }
    for (const line of input.chargeLines) {
      chargeInputs.push({
        currency: line.currency,
        buyAmount: parseNumeric(line.buyAmount),
        sellAmount: parseNumeric(line.sellAmount),
        quantity: parseNumeric(line.quantity),
        calcMethod: line.calcMethod ?? "flat",
        includedInTotal: line.includedInTotal ?? true,
      })
    }

    const totals = sumChargeLines(chargeInputs)

    try {
      return await this.dao.saveDraft({
        ...input,
        totalSellAmount: toNumericString(totals.sell),
        totalBuyAmount: toNumericString(totals.buy),
      })
    } catch (err) {
      rethrowDao(err)
    }
  }

  async send(input: SendQuoteInput): Promise<QuoteDetail> {
    const existing = await this.dao.getDetail(input.orgId, input.quoteId)
    if (!existing) {
      throw new QuoteServiceError("not_found", "Quote not found")
    }
    if (!quoteStatusCapabilities(existing.quote.status).sendable) {
      throw new QuoteServiceError(
        "not_editable",
        `Quote status ${existing.quote.status} cannot be sent`
      )
    }
    try {
      return await this.dao.send(input)
    } catch (err) {
      rethrowDao(err)
    }
  }

  async setOutcome(input: SetOutcomeInput): Promise<QuoteDetail> {
    const existing = await this.dao.getDetail(input.orgId, input.quoteId)
    if (!existing) {
      throw new QuoteServiceError("not_found", "Quote not found")
    }
    if (!quoteStatusCapabilities(existing.quote.status).canSetOutcome) {
      throw new QuoteServiceError(
        "invalid",
        `Quote status ${existing.quote.status} cannot set outcome`
      )
    }
    try {
      return await this.dao.setOutcome(input)
    } catch (err) {
      rethrowDao(err)
    }
  }

  async setStatus(input: {
    orgId: string
    quoteId: string
    status: string
    actorUserId?: string | null
  }): Promise<QuoteDetail> {
    if (!quoteStatusCapabilities(input.status).known) {
      throw new QuoteServiceError("invalid", `Unknown status ${input.status}`)
    }
    const existing = await this.dao.getDetail(input.orgId, input.quoteId)
    if (!existing) {
      throw new QuoteServiceError("not_found", "Quote not found")
    }
    try {
      return await this.dao.setStatus(input)
    } catch (err) {
      rethrowDao(err)
    }
  }

  async setOwner(input: {
    orgId: string
    quoteId: string
    ownerUserId: string | null
    actorUserId?: string | null
  }): Promise<QuoteDetail> {
    const existing = await this.dao.getDetail(input.orgId, input.quoteId)
    if (!existing) {
      throw new QuoteServiceError("not_found", "Quote not found")
    }
    try {
      return await this.dao.setOwner(input)
    } catch (err) {
      rethrowDao(err)
    }
  }

  async applyPricingTier(input: {
    orgId: string
    quoteId: string
    pricingTierId?: string | null
  }): Promise<QuoteDetail> {
    const existing = await this.dao.getDetail(input.orgId, input.quoteId)
    if (!existing) {
      throw new QuoteServiceError("not_found", "Quote not found")
    }

    let tierId = input.pricingTierId ?? null
    let tierName: string | null = null
    let marginMode = "percentage"
    let marginValue = toNumericString(DEFAULT_MARGIN_PCT)
    let minMarginPct: string | null = null
    let maxMarginPct: string | null = null

    if (this.pricingTiers) {
      const resolved = tierId
        ? await this.pricingTiers.getById(input.orgId, tierId)
        : await this.pricingTiers.getDefault(input.orgId)

      if (tierId && !resolved) {
        throw new QuoteServiceError("not_found", "Pricing tier not found")
      }

      if (resolved) {
        tierId = resolved.id
        tierName = resolved.name
        marginMode = resolved.marginMode
        marginValue = resolved.marginValue
        minMarginPct = resolved.minMarginPct
        maxMarginPct = resolved.maxMarginPct
      } else {
        tierName = `Default ${DEFAULT_MARGIN_PCT}%`
      }
    } else {
      tierName = `Default ${DEFAULT_MARGIN_PCT}%`
    }

    const applyInput: ApplyPricingTierInput = {
      orgId: input.orgId,
      quoteId: input.quoteId,
      pricingTierId: tierId,
      pricingTierName: tierName,
      marginMode,
      marginValue,
      minMarginPct,
      maxMarginPct,
    }

    try {
      return await this.dao.applyPricingTier(applyInput)
    } catch (err) {
      rethrowDao(err)
    }
  }

  async revise(input: ReviseQuoteInput): Promise<QuoteDetail> {
    const existing = await this.dao.getDetail(input.orgId, input.quoteId)
    if (!existing) {
      throw new QuoteServiceError("not_found", "Quote not found")
    }
    if (!quoteStatusCapabilities(existing.quote.status).revisable) {
      throw new QuoteServiceError(
        "invalid",
        `Quote status ${existing.quote.status} cannot be revised`
      )
    }
    try {
      return await this.dao.revise(input)
    } catch (err) {
      rethrowDao(err)
    }
  }

  async listEvents(
    orgId: string,
    quoteId: string
  ): Promise<QuoteEventRecord[]> {
    try {
      return await this.dao.listEvents(orgId, quoteId)
    } catch (err) {
      rethrowDao(err)
    }
  }

  async createBookingRequest(
    input: CreateBookingRequestInput
  ): Promise<BookingRequestRecord> {
    const existing = await this.dao.getDetail(input.orgId, input.quoteId)
    if (!existing) {
      throw new QuoteServiceError("not_found", "Quote not found")
    }
    if (!quoteStatusCapabilities(existing.quote.status).canCreateBooking) {
      throw new QuoteServiceError(
        "invalid",
        `Quote status ${existing.quote.status} cannot open a booking`
      )
    }
    try {
      return await this.dao.createBookingRequest(input)
    } catch (err) {
      rethrowDao(err)
    }
  }

  async listBookingRequests(
    orgId: string,
    quoteId: string
  ): Promise<BookingRequestRecord[]> {
    try {
      return await this.dao.listBookingRequests(orgId, quoteId)
    } catch (err) {
      rethrowDao(err)
    }
  }

  async applyOffer(input: ApplyOfferInput): Promise<QuoteDetail> {
    const existing = await this.dao.getDetail(input.orgId, input.quoteId)
    if (!existing) {
      throw new QuoteServiceError("not_found", "Quote not found")
    }
    if (!quoteStatusCapabilities(existing.quote.status).editable) {
      throw new QuoteServiceError(
        "not_editable",
        `Quote status ${existing.quote.status} is not editable`
      )
    }

    const lanes = detailToLaneWrites(existing)
    const offerLines = input.chargeLines

    if (lanes.length === 0) {
      lanes.push({
        sortOrder: 0,
        primaryServiceType: "fcl",
        originName: input.originName ?? null,
        destinationName: input.destinationName ?? null,
        cargos: [],
        legs: [
          {
            sortOrder: 0,
            serviceType: "fcl",
            inScope: true,
            originName: input.originName ?? null,
            destinationName: input.destinationName ?? null,
            carrierNameSnapshot: input.carrierName ?? null,
            vendorNameSnapshot: input.vendorName ?? null,
            sourceRateId: input.sourceRateId,
            transitDaysMin: input.transitDaysMin ?? null,
            transitDaysMax: input.transitDaysMax ?? null,
            fcl: null,
            air: null,
            cartage: null,
            chargeLines: offerLines,
          },
        ],
      })
    } else {
      const lane = lanes[0]!
      if (input.originName) lane.originName = input.originName
      if (input.destinationName) lane.destinationName = input.destinationName

      if (lane.legs.length === 0) {
        lane.legs.push({
          sortOrder: 0,
          serviceType: lane.primaryServiceType ?? "fcl",
          inScope: true,
          originName: input.originName ?? lane.originName ?? null,
          destinationName:
            input.destinationName ?? lane.destinationName ?? null,
          carrierNameSnapshot: input.carrierName ?? null,
          vendorNameSnapshot: input.vendorName ?? null,
          sourceRateId: input.sourceRateId,
          transitDaysMin: input.transitDaysMin ?? null,
          transitDaysMax: input.transitDaysMax ?? null,
          fcl: null,
          air: null,
          cartage: null,
          chargeLines: offerLines,
        })
      } else {
        const leg = lane.legs[0]!
        leg.carrierNameSnapshot =
          input.carrierName ?? leg.carrierNameSnapshot ?? null
        leg.vendorNameSnapshot =
          input.vendorName ?? leg.vendorNameSnapshot ?? null
        leg.sourceRateId = input.sourceRateId
        leg.transitDaysMin = input.transitDaysMin ?? leg.transitDaysMin ?? null
        leg.transitDaysMax = input.transitDaysMax ?? leg.transitDaysMax ?? null
        if (input.originName) leg.originName = input.originName
        if (input.destinationName) leg.destinationName = input.destinationName
        leg.chargeLines = offerLines
      }
    }

    return this.saveDraft({
      orgId: input.orgId,
      quoteId: input.quoteId,
      subject: existing.rfq.subject,
      incoterm: existing.quote.incoterm,
      commodity: existing.quote.commodity,
      displayCurrency: existing.quote.displayCurrency,
      customerCompanyId: existing.quote.customerCompanyId,
      customerNameSnapshot: existing.quote.customerNameSnapshot,
      customerEmailSnapshot: existing.quote.customerEmailSnapshot,
      customerCompanyType: existing.quote.customerCompanyType,
      labels: existing.quote.labels ?? [],
      validFrom: existing.quote.validFrom,
      validTo: existing.quote.validTo,
      lanes,
      chargeLines: detailToQuoteLevelCharges(existing),
    })
  }

  async exportPdf(input: {
    orgId: string
    quoteId: string
  }): Promise<ExportPdfResult> {
    const existing = await this.dao.getDetail(input.orgId, input.quoteId)
    if (!existing) {
      throw new QuoteServiceError("not_found", "Quote not found")
    }
    if (!quoteStatusCapabilities(existing.quote.status).canSetOutcome) {
      throw new QuoteServiceError(
        "invalid",
        "Quote must be sent before exporting a PDF"
      )
    }

    const version = existing.quote.version
    const payload = {
      quoteId: input.quoteId,
      orgId: input.orgId,
      version,
    }

    let send
    try {
      send = await this.dao.getLatestQuoteSend(input.orgId, input.quoteId)
    } catch (err) {
      rethrowDao(err)
    }
    if (!send) {
      throw new QuoteServiceError(
        "invalid",
        "No quote send record to attach PDF"
      )
    }

    const storageKey = `quotes/${input.orgId}/${input.quoteId}/sent/${send.id}/quote.pdf`
    const jobs = this.ports.jobs ?? null
    const runInline = this.ports.runPdfInline ?? true
    let jobId: string | null = null

    if (jobs) {
      const handle = await jobs.enqueue(QUOTE_PDF_JOB, payload, {
        dedupeKey: `quote.pdf:${input.quoteId}:${version}`,
      })
      jobId = handle.id
    }

    if (!runInline && jobs) {
      return {
        quoteId: input.quoteId,
        quoteSendId: send.id,
        storageKey,
        jobId,
      }
    }

    const storage = this.ports.storage ?? null
    if (storage) {
      await storage.putObject(storageKey, STUB_PDF_BYTES, "application/pdf")
    }

    try {
      await this.dao.setPdfStorageKey({
        orgId: input.orgId,
        quoteId: input.quoteId,
        quoteSendId: send.id,
        storageKey,
      })
    } catch (err) {
      rethrowDao(err)
    }

    return {
      quoteId: input.quoteId,
      quoteSendId: send.id,
      storageKey,
      jobId,
    }
  }
}
