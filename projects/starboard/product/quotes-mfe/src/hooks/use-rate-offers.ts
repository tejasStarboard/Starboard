import { useQuery } from "@tanstack/react-query"

import { quoteKeys } from "@/lib/quote-query-keys"
import { searchNetworkOffers, searchRates } from "@/lib/quotes-rates-api"

export function useRateOffers(input: {
  enabled: boolean
  origin?: string | null
  destination?: string | null
  spot: boolean
}) {
  const origin = input.origin ?? null
  const destination = input.destination ?? null

  return useQuery({
    queryKey: quoteKeys.rateOffers({
      origin,
      destination,
      spot: input.spot,
    }),
    enabled: input.enabled,
    queryFn: async () => {
      const params = {
        origin: origin || undefined,
        destination: destination || undefined,
      }
      if (input.spot) {
        // Contracts are listed on their own, so partners failing loses nothing else.
        return searchNetworkOffers(params).catch(() => [])
      }
      return searchRates(params)
    },
  })
}
