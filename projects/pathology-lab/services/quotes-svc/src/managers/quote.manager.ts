import type { QuoteService } from "../services/quote.service"
import type { CreateDraftInput, SaveDraftInput } from "../dao/quote.types"

export class QuoteManager {
  constructor(private readonly service: QuoteService) {}

  list(orgId: string) {
    return this.service.list(orgId)
  }

  get(orgId: string, quoteId: string) {
    return this.service.get(orgId, quoteId)
  }

  createDraft(input: CreateDraftInput) {
    return this.service.createDraft(input)
  }

  saveDraft(input: SaveDraftInput) {
    return this.service.saveDraft(input)
  }

  catalogLine(
    kind: "test" | "panel" | "surcharge",
    catalogId: string,
    rateListId: string | null
  ) {
    return this.service.catalogLine(kind, catalogId, rateListId)
  }
}
