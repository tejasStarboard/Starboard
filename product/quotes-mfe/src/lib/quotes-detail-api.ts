import { apiRequest } from "@workspace/api-client"

import type {
  BookingRequest,
  ExportPdfResult,
  PricingTier,
  QuoteDetail,
  QuoteEvent,
  QuoteHistoryItem,
  QuoteMeta,
} from "./quotes-api.types"

export async function getQuoteMeta(): Promise<QuoteMeta> {
  return apiRequest<QuoteMeta>("/api/v1/quotes/quotes/meta")
}

export async function getQuote(id: string): Promise<QuoteDetail> {
  return apiRequest<QuoteDetail>(`/api/v1/quotes/quotes/${id}`)
}

export async function saveQuote(
  id: string,
  body: Record<string, unknown>
): Promise<QuoteDetail> {
  return apiRequest<QuoteDetail>(`/api/v1/quotes/quotes/${id}`, {
    method: "PUT",
    body: JSON.stringify(body),
  })
}

export async function sendQuote(id: string): Promise<QuoteDetail> {
  return apiRequest<QuoteDetail>(`/api/v1/quotes/quotes/${id}/send`, {
    method: "POST",
  })
}

export async function setQuoteOutcome(
  id: string,
  status: "won" | "loss" | "expired",
  reason?: string
): Promise<QuoteDetail> {
  return apiRequest<QuoteDetail>(`/api/v1/quotes/quotes/${id}/outcome`, {
    method: "POST",
    body: JSON.stringify({ status, reason: reason ?? null }),
  })
}

export async function listPricingTiers(): Promise<PricingTier[]> {
  const body = await apiRequest<{ items: PricingTier[] }>(
    "/api/v1/quotes/pricing-tiers"
  )
  return body.items
}

export async function createPricingTier(input: {
  name: string
  marginMode?: "percentage" | "amount"
  marginValue: number | string
  isGlobalDefault?: boolean
  minMarginPct?: number | null
  maxMarginPct?: number | null
}): Promise<PricingTier> {
  return apiRequest<PricingTier>("/api/v1/quotes/pricing-tiers", {
    method: "POST",
    body: JSON.stringify(input),
  })
}

export async function applyPricingTier(
  quoteId: string,
  pricingTierId?: string | null
): Promise<QuoteDetail> {
  return apiRequest<QuoteDetail>(
    `/api/v1/quotes/quotes/${quoteId}/apply-pricing-tier`,
    {
      method: "POST",
      body: JSON.stringify({ pricingTierId: pricingTierId ?? null }),
    }
  )
}

export async function reviseQuote(id: string): Promise<QuoteDetail> {
  return apiRequest<QuoteDetail>(`/api/v1/quotes/quotes/${id}/revise`, {
    method: "POST",
  })
}

export async function listQuoteEvents(id: string): Promise<QuoteEvent[]> {
  const body = await apiRequest<{ items: QuoteEvent[] }>(
    `/api/v1/quotes/quotes/${id}/events`
  )
  return body.items
}

export async function listQuoteHistory(id: string): Promise<QuoteHistoryItem[]> {
  const body = await apiRequest<{ items: QuoteHistoryItem[] }>(
    `/api/v1/quotes/quotes/${id}/history`
  )
  return body.items
}

export async function getQuoteHistoryAt(
  id: string,
  historyId: string
): Promise<QuoteDetail> {
  return apiRequest<QuoteDetail>(
    `/api/v1/quotes/quotes/${id}/history/${historyId}`
  )
}

export async function restoreQuoteHistory(
  id: string,
  historyId: string,
  mode: "copy" | "replace"
): Promise<QuoteDetail> {
  return apiRequest<QuoteDetail>(
    `/api/v1/quotes/quotes/${id}/history/${historyId}/restore`,
    {
      method: "POST",
      body: JSON.stringify({ mode }),
    }
  )
}

export async function createBookingRequest(
  quoteId: string,
  input?: { channel?: string; notes?: string }
): Promise<BookingRequest> {
  return apiRequest<BookingRequest>(
    `/api/v1/quotes/quotes/${quoteId}/booking-requests`,
    {
      method: "POST",
      body: JSON.stringify(input ?? { channel: "manual" }),
    }
  )
}

export async function listBookingRequests(
  quoteId: string
): Promise<BookingRequest[]> {
  const body = await apiRequest<{ items: BookingRequest[] }>(
    `/api/v1/quotes/quotes/${quoteId}/booking-requests`
  )
  return body.items
}

export async function exportQuotePdf(
  quoteId: string
): Promise<ExportPdfResult> {
  return apiRequest<ExportPdfResult>(
    `/api/v1/quotes/quotes/${quoteId}/export-pdf`,
    { method: "POST" }
  )
}
