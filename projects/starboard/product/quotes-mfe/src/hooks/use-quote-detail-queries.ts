import { useQueries } from "@tanstack/react-query"
import type { PackCatalog } from "@workspace/quotes"
import { useMemo } from "react"

import { quoteKeys } from "@/lib/quote-query-keys"
import {
  getQuote,
  getQuoteMeta,
  listPricingTiers,
  listQuoteEvents,
} from "@/lib/quotes-detail-api"
import { getInstalledPack } from "@/lib/quotes-packs-api"
import type {
  PricingTier,
  QuoteDetail,
  QuoteEvent,
  QuoteMeta,
  QuoteOwnerOption,
} from "@/lib/quotes-api.types"

export function useQuoteDetailQueries(quoteId: string) {
  const results = useQueries({
    queries: [
      {
        queryKey: quoteKeys.detail(quoteId),
        queryFn: () => getQuote(quoteId),
      },
      {
        queryKey: quoteKeys.tiers(),
        queryFn: () => listPricingTiers(),
      },
      {
        queryKey: quoteKeys.events(quoteId),
        queryFn: () => listQuoteEvents(quoteId),
      },
      {
        queryKey: quoteKeys.meta(),
        queryFn: () => getQuoteMeta(),
      },
      {
        queryKey: quoteKeys.pack(),
        queryFn: () => getInstalledPack(),
      },
    ],
  })

  const detail = results[0].data as QuoteDetail | undefined
  const tiers = (results[1].data as PricingTier[] | undefined) ?? []
  const events = (results[2].data as QuoteEvent[] | undefined) ?? []
  const meta = results[3].data as QuoteMeta | undefined
  const pack = results[4].data as PackCatalog | undefined

  const owners: QuoteOwnerOption[] = meta?.owners ?? []

  const { customerOptions, labelSuggestions } = useMemo(() => {
    const customers = new Map<string, string>()
    const labels = new Map<string, string>()
    for (const name of meta?.customers ?? []) {
      const trimmed = name.trim()
      if (trimmed) customers.set(trimmed.toLowerCase(), trimmed)
    }
    for (const label of meta?.labels ?? []) {
      const trimmed = label.trim()
      if (trimmed) labels.set(trimmed.toLowerCase(), trimmed)
    }
    const current = detail?.quote.customerNameSnapshot?.trim()
    if (current) customers.set(current.toLowerCase(), current)
    for (const label of detail?.quote.labels ?? []) {
      const trimmed = label.trim()
      if (trimmed) labels.set(trimmed.toLowerCase(), trimmed)
    }
    return {
      customerOptions: [...customers.values()]
        .sort((a, b) => a.localeCompare(b))
        .map((name) => ({ value: name, label: name })),
      labelSuggestions: [...labels.values()].sort((a, b) => a.localeCompare(b)),
    }
  }, [detail, meta])

  const defaultTierId = tiers.find((tier) => tier.isGlobalDefault)?.id ?? ""
  const loading = results[0].isLoading
  const error = results[0].error

  return {
    detail,
    tiers,
    events,
    owners,
    customerOptions,
    labelSuggestions,
    defaultTierId,
    loading,
    error,
    tiersError: results[1].error,
    eventsError: results[2].error,
    metaError: results[3].error,
    pack,
    packError: results[4].error,
  }
}
