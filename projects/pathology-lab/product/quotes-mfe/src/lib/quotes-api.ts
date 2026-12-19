import { apiRequest } from "@workspace/api-client"
import type {
  PackCatalog,
  PathologyLineDetails,
  PathologyPanel,
  PathologyQuoteDetails,
  PathologyRateList,
  PathologySurcharge,
  PathologyTest,
} from "@pathology-lab/quotes"

export type PathologyChargeLine = {
  id?: string
  code: string | null
  name: string
  kind: string
  buyAmount: string | number | null
  sellAmount: string | number | null
  details: PathologyLineDetails
}

export type PathologyQuoteDetail = {
  quote: {
    id: string
    quoteNumber: string
    shortId: string
    status: string
    displayCurrency: string
    customerNameSnapshot: string | null
    customerEmailSnapshot: string | null
    validTo: string | null
    totalSellAmount: string | null
    details: PathologyQuoteDetails
  }
  rfq: { id: string; rfqNumber: string; subject: string | null }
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
}

export type PathologyCatalog = {
  tests: PathologyTest[]
  panels: PathologyPanel[]
  surcharges: PathologySurcharge[]
  rateLists: PathologyRateList[]
}

export function listQuotes() {
  return apiRequest<{ items: PathologyQuoteListItem[] }>(
    "/api/v1/quotes/quotes"
  )
}

export function createQuote() {
  return apiRequest<PathologyQuoteDetail>("/api/v1/quotes/quotes", {
    method: "POST",
    body: JSON.stringify({}),
  })
}

export function getQuote(id: string) {
  return apiRequest<PathologyQuoteDetail>(`/api/v1/quotes/quotes/${id}`)
}

export function saveQuote(
  id: string,
  body: {
    customerNameSnapshot: string | null
    customerEmailSnapshot: string | null
    displayCurrency: string
    validTo: string | null
    details: PathologyQuoteDetails
    chargeLines: PathologyChargeLine[]
  }
) {
  return apiRequest<PathologyQuoteDetail>(`/api/v1/quotes/quotes/${id}`, {
    method: "PUT",
    body: JSON.stringify(body),
  })
}

export function getCatalog() {
  return apiRequest<PathologyCatalog>("/api/v1/quotes/catalog")
}

export function getInstalledPack() {
  return apiRequest<PackCatalog>("/api/v1/quotes/packs/installed")
}

export function previewCatalogLine(
  quoteId: string,
  kind: "test" | "panel" | "surcharge",
  catalogId: string,
  rateListId: PathologyQuoteDetails["rateListId"]
) {
  return apiRequest<PathologyChargeLine>(
    `/api/v1/quotes/quotes/${quoteId}/lines`,
    {
      method: "POST",
      body: JSON.stringify({ kind, catalogId, rateListId }),
    }
  )
}
