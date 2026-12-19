import type {
  ApplyOfferInput,
  BookingRequestRecord,
  CreateBookingRequestInput,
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

  createBookingRequest(
    input: CreateBookingRequestInput
  ): Promise<BookingRequestRecord> {
    return this.service.createBookingRequest(input)
  }

  listBookingRequests(
    orgId: string,
    quoteId: string
  ): Promise<BookingRequestRecord[]> {
    return this.service.listBookingRequests(orgId, quoteId)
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
