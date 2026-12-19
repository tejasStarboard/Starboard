import {
  lineFromPanel,
  lineFromSurcharge,
  lineFromTest,
  readPathologyQuoteDetails,
  type PathologyChargeLineDraft,
} from "@pathology-lab/quotes"

import { QuoteDao, QuoteNotFoundError } from "../dao/quote.dao"
import type {
  CreateDraftInput,
  PathologyQuoteDetail,
  SaveDraftInput,
} from "../dao/quote.types"

export class QuoteServiceError extends Error {
  constructor(
    readonly code: "not_found" | "invalid",
    message: string
  ) {
    super(message)
    this.name = "QuoteServiceError"
  }
}

export class QuoteService {
  constructor(private readonly dao: QuoteDao) {}

  list(orgId: string) {
    return this.dao.listByOrg(orgId)
  }

  async get(orgId: string, quoteId: string) {
    try {
      return await this.dao.getDetail(orgId, quoteId)
    } catch (err) {
      if (err instanceof QuoteNotFoundError) {
        throw new QuoteServiceError("not_found", err.message)
      }
      throw err
    }
  }

  createDraft(input: CreateDraftInput) {
    return this.dao.createDraft(input)
  }

  async saveDraft(input: SaveDraftInput) {
    try {
      return await this.dao.saveDraft(input)
    } catch (err) {
      if (err instanceof QuoteNotFoundError) {
        throw new QuoteServiceError("not_found", err.message)
      }
      throw err
    }
  }

  catalogLine(
    kind: "test" | "panel" | "surcharge",
    catalogId: string,
    rateListId: string | null
  ): PathologyChargeLineDraft {
    const line =
      kind === "test"
        ? lineFromTest(catalogId, rateListId)
        : kind === "panel"
          ? lineFromPanel(catalogId, rateListId)
          : lineFromSurcharge(catalogId)
    if (!line) {
      throw new QuoteServiceError("invalid", "Unknown catalog item")
    }
    return line
  }

  rateListIdFromDetail(detail: PathologyQuoteDetail): string | null {
    return readPathologyQuoteDetails(detail.quote.details).rateListId
  }
}
