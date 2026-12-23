import type { SpotQuoteInputs } from "@workspace/quotes/spot-link"
import { useEffect, useLayoutEffect, useRef } from "react"

import { readActiveQuoteInputs } from "@/link/quote-inputs"

/**
 * Reports the quote in the active tab: once when the panel opens, then each
 * time it differs from the last one reported. `null` means the active tab has
 * no quote.
 */
export function useQuoteTab(onQuote: (quote: SpotQuoteInputs | null) => void) {
  const latest = useRef(onQuote)
  useLayoutEffect(() => {
    latest.current = onQuote
  })

  useEffect(() => {
    let watching = true
    let reads = 0
    let reported = ""

    async function check() {
      const read = ++reads
      const quote = await readActiveQuoteInputs()
      // A later check has the newer answer.
      if (!watching || read !== reads) return
      const next = JSON.stringify(quote)
      if (next === reported) return
      reported = next
      latest.current(quote)
    }

    const onChange = () => void check()
    const onUpdated = (_tabId: number, change: { url?: string }) => {
      if (change.url) onChange()
    }

    chrome.tabs.onActivated.addListener(onChange)
    chrome.tabs.onUpdated.addListener(onUpdated)
    chrome.storage.session.onChanged.addListener(onChange)
    onChange()

    return () => {
      watching = false
      chrome.tabs.onActivated.removeListener(onChange)
      chrome.tabs.onUpdated.removeListener(onUpdated)
      chrome.storage.session.onChanged.removeListener(onChange)
    }
  }, [])
}
