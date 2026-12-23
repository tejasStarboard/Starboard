import type { SpotQuoteInputs } from "@workspace/quotes/spot-link"
import { useEffect, useRef, useState } from "react"

import { sendExtensionMessage } from "@/chrome/runtime"
import { useQuoteTab } from "@/hooks/use-quote-tab"
import {
  canSearchQuote,
  followQuote,
  isQuoteSearch,
  quoteSearchKey,
  searchKey,
  type ShownSearch,
} from "@/quote/quote-follow"
import { toQuotePrefill } from "@/quote/quote-prefill"
import {
  quoteFormSchema,
  type QuoteFormValues,
} from "@/quote/quote-form-schema"
import type { QuoteFormApi } from "@/quote/use-quote-form"
import { toastCaught, toastError } from "@/toast"

/**
 * Ties the panel to the quote in the active tab. The form follows the quote,
 * and results follow the quote page's spot search. A search started here
 * switches spot rates on for the quote.
 */
export function useQuoteAutofill({
  form,
  canSearch,
  onFill,
  onClear,
  onFollow,
}: {
  form: QuoteFormApi
  canSearch: boolean
  /** The quote's route or containers changed. */
  onFill: (complete: boolean) => void
  /** What is listed no longer belongs to the quote. */
  onClear: () => void
  /** Show the search the quote page is running. */
  onFollow: (values: QuoteFormValues, since: number) => void
}) {
  const [quote, setQuote] = useState<SpotQuoteInputs | null>(null)
  const [waiting, setWaiting] = useState<{ since: number } | null>(null)
  const filled = useRef("")
  const reported = useRef("")
  const shown = useRef<ShownSearch | null>(null)

  function fill(next: SpotQuoteInputs) {
    const prefill = toQuotePrefill(next)
    form.setFieldValue("origin", prefill.origin)
    form.setFieldValue("destination", prefill.destination)
    form.setFieldValue("containers", prefill.containers)
    form.setFieldValue("etd", next.spot.departsFrom)
  }

  useQuoteTab((next) => {
    setQuote(next)
    if (!next) return
    // Leaving the tab and coming back changes nothing.
    const report = JSON.stringify(next)
    if (report === reported.current) return
    reported.current = report
    // A change to the spot switch alone keeps what was typed here.
    const key = JSON.stringify([next.quoteId, quoteSearchKey(next)])
    if (key !== filled.current) {
      filled.current = key
      fill(next)
      onFill(canSearchQuote(next))
    }

    const step = followQuote(next, shown.current)
    if (step.type === "follow") {
      fill(next)
      setWaiting({ since: step.since })
    } else {
      setWaiting(null)
    }
    if (step.type === "clear") {
      shown.current = null
      onClear()
    }
  })

  useEffect(() => {
    if (!waiting || !canSearch) return
    setWaiting(null)
    const values = quoteFormSchema.safeParse(form.state.values).data
    if (!values) return
    shown.current = { key: searchKey(values), at: Date.now() }
    onFollow(values, waiting.since)
  }, [waiting, canSearch, form, onFollow])

  /**
   * Call with a search started in the panel. Spot rates go on for the quote
   * when it is the quote being searched; `false` when it is something else.
   */
  function claim(values: QuoteFormValues): boolean {
    shown.current = { key: searchKey(values), at: Date.now() }
    if (!quote || !isQuoteSearch(values, quote)) return false
    void sendExtensionMessage({
      type: "ENABLE_QUOTE_SPOT",
      quoteId: quote.quoteId,
      etd: values.etd,
    })
      .then((response) => {
        if (!response.ok) toastError(response.error)
      })
      .catch((error: unknown) => {
        toastCaught(error, "Could not reach the quote.")
      })
    return true
  }

  /** Searches the quote as it stands, whatever was typed here. */
  function searchQuote() {
    if (!quote) return
    fill(quote)
    void form.handleSubmit()
  }

  return { quote, waiting: Boolean(waiting), claim, searchQuote }
}
