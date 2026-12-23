import type { SpotQuoteInputs } from "@workspace/quotes/spot-link"

import { FCL_CONTAINER_TYPES } from "@/quote/containers"
import {
  quoteFormDefaults,
  type QuoteFormValues,
} from "@/quote/quote-form-schema"

/** The route and containers a quote decides. */
export type QuotePrefill = Pick<
  QuoteFormValues,
  "origin" | "destination" | "containers"
>

export function toQuotePrefill(quote: SpotQuoteInputs): QuotePrefill {
  const containers = quote.containers.flatMap((container) => {
    const containerType = FCL_CONTAINER_TYPES.find(
      (type) => type === container.containerType
    )
    return containerType ? [{ ...container, containerType }] : []
  })
  return {
    origin: quote.originCode,
    destination: quote.destinationCode,
    containers: containers.length ? containers : quoteFormDefaults.containers,
  }
}
