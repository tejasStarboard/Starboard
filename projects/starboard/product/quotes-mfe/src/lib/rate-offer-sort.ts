import { convertToBase, type FxRateTable } from "@workspace/fx/convert"

import type { RateOffer } from "@/lib/quotes-api.types"

export type RateSortKey = "price" | "transit" | "departure"
export type RateSortDirection = "asc" | "desc"
export type RateSort = { key: RateSortKey; direction: RateSortDirection }

export const DEFAULT_RATE_SORT: RateSort = { key: "price", direction: "asc" }

/** `null` when the rate does not say, or its currency has no rate yet. */
function sortValue(
  offer: RateOffer,
  key: RateSortKey,
  fx: FxRateTable
): number | null {
  if (key === "transit") {
    return offer.transitDaysMax ?? offer.transitDaysMin ?? null
  }
  if (key === "departure") {
    const day = offer.live?.departure?.slice(0, 10)
    return day ? Date.parse(day) : null
  }
  if (offer.live) return offer.live.total
  const code = offer.currency.trim().toUpperCase()
  if (code !== fx.base && !fx.rates[code]) return null
  return convertToBase(Number(offer.buyAmount), code, fx)
}

/** Rates with no value for the chosen order stay last in both directions. */
export function sortRateOffers(
  offers: readonly RateOffer[],
  sort: RateSort,
  fx: FxRateTable
): RateOffer[] {
  const sign = sort.direction === "asc" ? 1 : -1
  return [...offers].sort((left, right) => {
    const a = sortValue(left, sort.key, fx)
    const b = sortValue(right, sort.key, fx)
    if (a === null || b === null) {
      return Number(a === null) - Number(b === null)
    }
    return (a - b) * sign
  })
}
