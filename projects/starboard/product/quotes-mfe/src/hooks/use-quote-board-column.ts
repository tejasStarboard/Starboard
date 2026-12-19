import { useInfiniteQuery } from "@tanstack/react-query"
import type { QuoteStatus } from "@workspace/quotes"

import { quoteKeys } from "@/lib/quote-query-keys"
import { listQuotes } from "@/lib/quotes-list-api"
import type { QuoteListFilters } from "@/lib/quotes-api.types"

export const BOARD_COLUMN_PAGE_SIZE = 10

export function useQuoteBoardColumn(
  filters: QuoteListFilters,
  status: QuoteStatus,
  enabled = true
) {
  return useInfiniteQuery({
    queryKey: quoteKeys.boardColumn(filters, status),
    queryFn: ({ pageParam }) =>
      listQuotes({
        ...filters,
        status: [status],
        limit: BOARD_COLUMN_PAGE_SIZE,
        offset: pageParam,
      }),
    enabled,
    initialPageParam: 0,
    getNextPageParam: (lastPage, pages) => {
      const loaded = pages.reduce((sum, page) => sum + page.items.length, 0)
      return loaded < lastPage.total ? loaded : undefined
    },
  })
}
