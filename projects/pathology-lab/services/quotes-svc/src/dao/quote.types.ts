import type {
  PathologyLineDetails,
  PathologyQuoteDetails,
  QuoteStatus,
} from "@pathology-lab/quotes"

export type PathologyChargeLine = {
  id: string
  sortOrder: number
  code: string | null
  name: string
  kind: string
  currency: string
  buyAmount: string | null
  sellAmount: string | null
  includedInTotal: boolean
  details: PathologyLineDetails
}

export type PathologyQuote = {
  id: string
  orgId: string
  rfqId: string
  quoteNumber: string
  shortId: string
  status: QuoteStatus | string
  version: number
  displayCurrency: string
  customerNameSnapshot: string | null
  customerEmailSnapshot: string | null
  validFrom: string | null
  validTo: string | null
  totalSellAmount: string | null
  totalBuyAmount: string | null
  details: PathologyQuoteDetails
  createdAt: string
  updatedAt: string
}

export type PathologyQuoteDetail = {
  quote: PathologyQuote
  rfq: {
    id: string
    rfqNumber: string
    subject: string | null
  }
  chargeLines: PathologyChargeLine[]
}

export type PathologyQuoteListItem = {
  id: string
  quoteNumber: string
  shortId: string
  status: string
  customerNameSnapshot: string | null
  totalSellAmount: string | null
  displayCurrency: string
  updatedAt: string
}

export type CreateDraftInput = {
  orgId: string
  userId: string
  customerNameSnapshot?: string | null
}

export type SaveDraftInput = {
  orgId: string
  quoteId: string
  actorUserId: string | null
  customerNameSnapshot: string | null
  customerEmailSnapshot: string | null
  displayCurrency: string
  validTo: string | null
  details: PathologyQuoteDetails
  chargeLines: Array<{
    code: string | null
    name: string
    kind: string
    buyAmount: string | number | null
    sellAmount: string | number | null
    details: PathologyLineDetails
  }>
}
