import { useQuery } from "@tanstack/react-query"
import { useDebouncedValue } from "@workspace/shell-kit"

import { quoteKeys } from "@/lib/quote-query-keys"
import { searchQuoteCustomers } from "@/lib/quotes-list-api"

export function useCustomerSearch(query: string) {
  const debounced = useDebouncedValue(query.trim(), 200)
  const searching = debounced.length > 0
  return useQuery({
    queryKey: quoteKeys.customerSearch(debounced),
    queryFn: () => searchQuoteCustomers(debounced, searching ? 20 : 5),
  })
}
