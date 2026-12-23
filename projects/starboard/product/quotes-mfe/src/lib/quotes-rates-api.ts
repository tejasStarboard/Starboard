import { apiRequest } from "@workspace/api-client"
import type { FxRateTable } from "@workspace/fx"

import type { QuoteDetail, RateOffer } from "./quotes-api.types"

export async function searchRates(input?: {
  origin?: string
  destination?: string
}): Promise<RateOffer[]> {
  const body = await apiRequest<{ items: RateOffer[] }>(
    "/api/v1/contracts/rates/search",
    {
      method: "POST",
      body: JSON.stringify(input ?? {}),
    }
  )
  return body.items
}

export async function searchNetworkOffers(input?: {
  origin?: string
  destination?: string
}): Promise<RateOffer[]> {
  const body = await apiRequest<{ items: RateOffer[] }>(
    "/api/v1/network/offers/search",
    {
      method: "POST",
      body: JSON.stringify(input ?? {}),
    }
  )
  return body.items
}

export async function applyOffer(
  quoteId: string,
  offer: RateOffer
): Promise<QuoteDetail> {
  return apiRequest<QuoteDetail>(
    `/api/v1/quotes/quotes/${quoteId}/apply-offer`,
    {
      method: "POST",
      body: JSON.stringify({
        source: offer.source,
        sourceRateId: offer.id,
        carrierName: offer.carrierName,
        vendorName: offer.vendorName,
        originName: offer.origin,
        destinationName: offer.destination,
        transitDaysMin: offer.transitDaysMin ?? null,
        transitDaysMax: offer.transitDaysMax ?? null,
        chargeLines: offer.chargeLines,
      }),
    }
  )
}

export async function fetchFxRates(base: string): Promise<FxRateTable> {
  return apiRequest<FxRateTable>(
    `/api/v1/quotes/fx-rates?base=${encodeURIComponent(base)}`
  )
}
