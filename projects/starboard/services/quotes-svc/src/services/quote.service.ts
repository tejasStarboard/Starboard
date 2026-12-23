import { FxModule, type FxRatesPort } from "@workspace/fx"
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
  CreateDraftInput,
  ExportPdfResult,
  QuoteDao,
  QuoteDetail,
  QuoteEventRecord,
  QuoteHistoryRecord,
  QuoteListFilters,
  QuoteListResult,
  QuoteMeta,
  QuoteOwnerOption,
  RestoreHistoryInput,
  ReviseQuoteInput,
  SaveDraftInput,
  SendQuoteInput,
  SetOutcomeInput,
} from "../dao/quote.dao"
import type { PricingTierDao } from "../dao/pricing-tier.dao"
import { allChargeLines, resolveQuoteRates } from "./quote-fx.service"
import { applyOfferToQuote } from "./quote-offer.service"
import { exportQuotePdf } from "./quote-pdf.service"
import { QuoteServiceError, rethrowDao } from "./quote-service-error"

export { QUOTE_PDF_JOB } from "./quote-pdf.service"
export { QuoteServiceError } from "./quote-service-error"

export type QuoteServicePorts = {
  jobs?: JobsPort | null
  storage?: StoragePort | null
  /** When true (default for memory jobs), write stub PDF in-process. */
  runPdfInline?: boolean
  fx?: FxRatesPort
}

export class QuoteService {
  readonly #fx: FxRatesPort

  constructor(
    private readonly dao: QuoteDao,
    private readonly pricingTiers?: PricingTierDao,
    private readonly ports: QuoteServicePorts = {}
  ) {
    this.#fx = ports.fx ?? new FxModule().create()
  }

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

  listMeta(orgId: string): Promise<QuoteMeta> {
    return this.dao.listMeta(orgId)
  }

  searchCustomers(
    orgId: string,
    input?: { q?: string; limit?: number }
  ): Promise<string[]> {
    return this.dao.searchCustomers(orgId, input)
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
        if (leg.isRateAlternative) continue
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

    const existing = await this.dao.getDetail(input.orgId, input.quoteId)
    const fxRates = await resolveQuoteRates(this.#fx, {
      base: input.displayCurrency ?? existing?.quote.displayCurrency ?? "USD",
      lines: [
        ...input.lanes.flatMap((lane) =>
          lane.legs.flatMap((leg) => leg.chargeLines)
        ),
        ...input.chargeLines,
      ],
      screen: input.fxRates,
      saved: existing?.quote.fxRates,
    })
    const totals = sumChargeLines(chargeInputs, fxRates)

    try {
      return await this.dao.saveDraft({
        ...input,
        fxRates,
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

    const fxRates = await resolveQuoteRates(this.#fx, {
      base: existing.quote.displayCurrency,
      lines: allChargeLines(existing),
      saved: existing.quote.fxRates,
    })

    const applyInput: ApplyPricingTierInput = {
      fxRates,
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

  async listHistory(
    orgId: string,
    quoteId: string
  ): Promise<QuoteHistoryRecord[]> {
    try {
      return await this.dao.listHistory(orgId, quoteId)
    } catch (err) {
      rethrowDao(err)
    }
  }

  async getHistoryAt(
    orgId: string,
    quoteId: string,
    historyId: string
  ): Promise<QuoteDetail> {
    try {
      await this.dao.listHistory(orgId, quoteId)
      return await this.dao.getHistoryAt(orgId, quoteId, historyId)
    } catch (err) {
      rethrowDao(err)
    }
  }

  async restoreHistory(input: RestoreHistoryInput): Promise<QuoteDetail> {
    const existing = await this.dao.getDetail(input.orgId, input.quoteId)
    if (!existing) {
      throw new QuoteServiceError("not_found", "Quote not found")
    }
    if (
      input.mode === "replace" &&
      !quoteStatusCapabilities(existing.quote.status).editable
    ) {
      throw new QuoteServiceError(
        "not_editable",
        `Quote status ${existing.quote.status} is not editable`
      )
    }
    try {
      return await this.dao.restoreHistory(input)
    } catch (err) {
      rethrowDao(err)
    }
  }

  applyOffer(input: ApplyOfferInput): Promise<QuoteDetail> {
    return applyOfferToQuote(
      this.dao,
      (saveInput) => this.saveDraft(saveInput),
      input
    )
  }

  exportPdf(input: {
    orgId: string
    quoteId: string
  }): Promise<ExportPdfResult> {
    return exportQuotePdf(this.dao, this.ports, input)
  }
}
