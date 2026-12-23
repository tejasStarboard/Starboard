import { useQuery } from "@tanstack/react-query"
import type { FxRateTable } from "@workspace/fx"
import { useState } from "react"

import { quoteKeys } from "@/lib/quote-query-keys"
import { fetchFxRates } from "@/lib/quotes-rates-api"

export type QuoteFx = {
  /** Rates the screen calculates with; also sent when saving. */
  table: FxRateTable
  /** Current rates that differ from the ones this quote holds. */
  newer: FxRateTable["rates"]
  updated: boolean
  update: () => void
}

const REFRESH_MS = 5 * 60 * 1000

/** A quote keeps its saved rates until the user asks for current ones. */
export function useQuoteFx(
  currency: string,
  saved: FxRateTable | null | undefined
): QuoteFx {
  const base = currency.trim().toUpperCase() || "USD"
  // The rates on screen when the user last asked to update. Later refreshes
  // must not change the quote without being asked for.
  const [accepted, setAccepted] = useState<FxRateTable | null>(null)
  const current = useQuery({
    queryKey: quoteKeys.fxRates(base),
    queryFn: () => fetchFxRates(base),
    // The server renews rates hourly; asking often picks the new ones up soon.
    staleTime: REFRESH_MS,
    refetchInterval: REFRESH_MS,
  }).data

  const held = saved?.base === base ? saved.rates : {}
  const latest = current?.base === base ? current.rates : {}
  const chosen = Object.entries(
    accepted?.base === base ? accepted.rates : {}
  ).filter(([code]) => held[code])
  const kept = { ...held, ...Object.fromEntries(chosen) }
  const newer = Object.fromEntries(
    Object.entries(latest).filter(
      ([code, rate]) => kept[code] && kept[code].rate !== rate.rate
    )
  )

  // Once the quote is saved with these rates there is nothing left to update.
  const updated = chosen.some(([code, rate]) => held[code]?.rate !== rate.rate)

  return {
    table: { base, rates: { ...latest, ...kept } },
    newer,
    updated,
    update: () => setAccepted({ base, rates: latest }),
  }
}
