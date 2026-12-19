import { useMemo } from "react"

type QuoteOwnerLike = {
  id: string
  name: string
  email?: string
}

export function useQuoteOwnersById<T extends QuoteOwnerLike>(owners: T[]) {
  return useMemo(
    () => new Map(owners.map((owner) => [owner.id, owner])),
    [owners]
  )
}
