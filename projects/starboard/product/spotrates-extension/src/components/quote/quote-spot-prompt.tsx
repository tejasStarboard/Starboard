import type { SpotQuoteInputs } from "@workspace/quotes/spot-link"
import { Button } from "@workspace/ui/components/button"

import { canSearchQuote } from "@/quote/quote-follow"

/**
 * Offers to search the quote on screen when its page has no spot search to
 * show here.
 */
export function QuoteSpotPrompt({
  quote,
  disabled,
  onSearch,
}: {
  quote: SpotQuoteInputs
  disabled: boolean
  onSearch: () => void
}) {
  const { on, searchedAt } = quote.spot
  if (!canSearchQuote(quote) || (on && searchedAt !== null)) return null

  return (
    <Button
      type="button"
      variant="link"
      size="sm"
      className="h-auto self-start px-0"
      disabled={disabled}
      onClick={onSearch}
    >
      {on
        ? "Search spot rates for this quote"
        : "Enable spot rates for this quote"}
    </Button>
  )
}
