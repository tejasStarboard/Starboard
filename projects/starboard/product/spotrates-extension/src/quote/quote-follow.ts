import type { SpotQuoteInputs } from "@workspace/quotes/spot-link"

import { toQuotePrefill, type QuotePrefill } from "@/quote/quote-prefill"

/** The search the panel is showing, or has just asked for. */
export type ShownSearch = { key: string; at: number }

/** A page search this close to the panel's own is the same one. */
const SAME_SEARCH_MS = 5_000

/** What a search depends on, so two of them compare equal. */
export function searchKey(search: QuotePrefill & { etd: string }): string {
  return JSON.stringify([
    search.origin,
    search.destination,
    search.containers.map((load) => [
      load.containerType,
      load.qty,
      load.weightKg,
    ]),
    search.etd,
  ])
}

/** Whether the quote has enough on it to be searched. */
export function canSearchQuote(quote: SpotQuoteInputs): boolean {
  const { originCode, destinationCode, containers } = quote
  return Boolean(originCode && destinationCode && containers.length)
}

export function quoteSearchKey(quote: SpotQuoteInputs): string {
  return searchKey({ ...toQuotePrefill(quote), etd: quote.spot.departsFrom })
}

/**
 * Whether the form is asking for the quote's own rates. The departure date may
 * differ: the quote page takes it from the panel.
 */
export function isQuoteSearch(
  values: QuotePrefill,
  quote: SpotQuoteInputs
): boolean {
  const etd = quote.spot.departsFrom
  return (
    canSearchQuote(quote) &&
    searchKey({ ...values, etd }) === quoteSearchKey(quote)
  )
}

/**
 * What the panel does when the quote page reports. It only ever searches what
 * the page has searched: `follow` shows that search, `clear` drops results the
 * quote no longer stands behind.
 */
export function followQuote(
  quote: SpotQuoteInputs,
  shown: ShownSearch | null
): { type: "follow"; since: number } | { type: "clear" } | { type: "keep" } {
  const { on, searchedAt } = quote.spot
  const same = shown?.key === quoteSearchKey(quote)

  if (on && searchedAt !== null && canSearchQuote(quote)) {
    return same && searchedAt - shown.at <= SAME_SEARCH_MS
      ? { type: "keep" }
      : { type: "follow", since: searchedAt }
  }
  return shown && (!same || !on) ? { type: "clear" } : { type: "keep" }
}
