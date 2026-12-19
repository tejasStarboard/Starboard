import { useQuery } from "@tanstack/react-query"

import { quoteKeys } from "@/lib/quote-query-keys"
import { listQuotes } from "@/lib/quotes-list-api"
import type { QuoteListFilters } from "@/lib/quotes-api.types"

export function useQuoteListQuery(filters: QuoteListFilters, enabled = true) {
  return useQuery({
    queryKey: quoteKeys.list(filters),
    queryFn: () => listQuotes(filters),
    enabled,
  })
}
