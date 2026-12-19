import { useMutation, useQuery } from "@tanstack/react-query"
import { useDebouncedValue } from "@workspace/shell-kit"

import {
  autocompletePlaces,
  getPlaceDetails,
} from "@/lib/geodata-api"
import { quoteKeys } from "@/lib/quote-query-keys"

export function usePlaceAutocomplete(query: string) {
  const debounced = useDebouncedValue(query.trim(), 300)
  return useQuery({
    queryKey: quoteKeys.placeAutocomplete(debounced),
    queryFn: () => autocompletePlaces(debounced),
    enabled: debounced.length >= 2,
  })
}

export function usePlaceDetails() {
  return useMutation({
    mutationFn: (placeId: string) => getPlaceDetails(placeId),
  })
}
