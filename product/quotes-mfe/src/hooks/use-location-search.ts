import { useQuery } from "@tanstack/react-query"
import { useDebouncedValue } from "@workspace/shell-kit"

import { quoteKeys } from "@/lib/quote-query-keys"
import { getLocationByCode, searchLocations } from "@/lib/quotes-list-api"

export function useLocationSearch(query: string) {
  const debounced = useDebouncedValue(query, 200)
  return useQuery({
    queryKey: quoteKeys.locationSearch(debounced),
    queryFn: () => searchLocations(debounced),
  })
}

export function useLocationByCode(code: string) {
  return useQuery({
    queryKey: quoteKeys.locationByCode(code),
    queryFn: () => getLocationByCode(code),
    enabled: Boolean(code),
  })
}
