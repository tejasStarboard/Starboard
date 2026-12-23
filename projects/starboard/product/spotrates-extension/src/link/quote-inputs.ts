import {
  spotQuoteInputsSchema,
  type SpotQuoteInputs,
} from "@workspace/quotes/spot-link"

import { APP_ORIGINS } from "@/link/app-origin"

/**
 * What each quote tab holds. It lives in `chrome.storage.session`, so it stays
 * in memory and is gone when Chrome closes.
 */
const PREFIX = "quote-inputs:"

let writes: Promise<unknown> = Promise.resolve()

/** `null` forgets every tab's quote. */
export function saveQuoteInputs(tabId: number, quote: SpotQuoteInputs | null) {
  // One at a time, so forgetting cannot undo a quote sent just after it.
  writes = writes
    .then(async () => {
      if (quote) {
        await chrome.storage.session.set({ [PREFIX + tabId]: quote })
        return
      }
      const stored = await chrome.storage.session.get(null)
      await chrome.storage.session.remove(
        Object.keys(stored).filter((key) => key.startsWith(PREFIX))
      )
    })
    .catch(() => {})
}

/** Whether a tab at this address is still showing that quote. */
export function showsQuote(url: string | undefined, quoteId: string) {
  if (!url || !URL.canParse(url)) return false
  const { origin, pathname } = new URL(url)
  return (
    APP_ORIGINS.includes(origin) &&
    pathname.replace(/\/$/, "") === `/quotes/${quoteId}`
  )
}

/** The inputs of the quote in the active tab of this window, if it has one. */
export async function readActiveQuoteInputs(): Promise<SpotQuoteInputs | null> {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true })
  if (tab?.id === undefined) return null
  const key = PREFIX + tab.id
  const stored = await chrome.storage.session.get(key)
  const quote = spotQuoteInputsSchema.safeParse(stored[key]).data
  return quote && showsQuote(tab.url, quote.quoteId) ? quote : null
}
