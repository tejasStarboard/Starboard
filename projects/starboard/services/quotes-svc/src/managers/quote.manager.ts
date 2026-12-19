import type {
  ApplyOfferInput,
  CreateDraftInput,
  ExportPdfResult,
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
  SetOwnerInput,
  SetStatusInput,
} from "../dao/quote.dao"
import type { QuoteService } from "../services/quote.service"

export class QuoteManager {
  constructor(private readonly service: QuoteService) {}

  list(orgId: string, filters?: QuoteListFilters): Promise<QuoteListResult> {
    return this.service.list(orgId, filters)
  }

  listOwners(orgId: string): Promise<QuoteOwnerOption[]> {
    return this.service.listOwners(orgId)
  }

  listMeta(orgId: string): Promise<QuoteMeta> {
    return this.service.listMeta(orgId)
  }

  searchCustomers(
    orgId: string,
    input?: { q?: string; limit?: number }
  ): Promise<string[]> {
    return this.service.searchCustomers(orgId, input)
  }

  get(orgId: string, quoteId: string): Promise<QuoteDetail> {
    return this.service.get(orgId, quoteId)
  }

  createDraft(input: CreateDraftInput): Promise<QuoteDetail> {
    return this.service.createDraft(input)
  }

  saveDraft(
    input: Omit<SaveDraftInput, "totalSellAmount" | "totalBuyAmount">
  ): Promise<QuoteDetail> {
    return this.service.saveDraft(input)
  }

  send(input: SendQuoteInput): Promise<QuoteDetail> {
    return this.service.send(input)
  }

  setOutcome(input: SetOutcomeInput): Promise<QuoteDetail> {
    return this.service.setOutcome(input)
  }

  setStatus(input: SetStatusInput): Promise<QuoteDetail> {
    return this.service.setStatus(input)
  }

  setOwner(input: SetOwnerInput): Promise<QuoteDetail> {
    return this.service.setOwner(input)
  }

  applyPricingTier(input: {
    orgId: string
    quoteId: string
    pricingTierId?: string | null
  }): Promise<QuoteDetail> {
    return this.service.applyPricingTier(input)
  }

  revise(input: ReviseQuoteInput): Promise<QuoteDetail> {
    return this.service.revise(input)
  }

  listEvents(orgId: string, quoteId: string): Promise<QuoteEventRecord[]> {
    return this.service.listEvents(orgId, quoteId)
  }

  listHistory(orgId: string, quoteId: string): Promise<QuoteHistoryRecord[]> {
    return this.service.listHistory(orgId, quoteId)
  }

  getHistoryAt(
    orgId: string,
    quoteId: string,
    historyId: string
  ): Promise<QuoteDetail> {
    return this.service.getHistoryAt(orgId, quoteId, historyId)
  }

  restoreHistory(input: RestoreHistoryInput): Promise<QuoteDetail> {
    return this.service.restoreHistory(input)
  }

  applyOffer(input: ApplyOfferInput): Promise<QuoteDetail> {
    return this.service.applyOffer(input)
  }

  exportPdf(input: {
    orgId: string
    quoteId: string
  }): Promise<ExportPdfResult> {
    return this.service.exportPdf(input)
  }
}
