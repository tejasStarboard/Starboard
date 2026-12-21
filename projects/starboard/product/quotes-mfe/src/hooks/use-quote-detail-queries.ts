import { useQueries } from "@tanstack/react-query"
import type { PackCatalog } from "@workspace/quotes"
import { useMemo } from "react"

import { listCrmAccounts } from "@/lib/crm-accounts-api"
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
      {
        queryKey: quoteKeys.crmCustomers(),
        queryFn: () => listCrmAccounts({ role: "customer" }),
      },
    ],
  })

  const detail = results[0].data as QuoteDetail | undefined
  const tiers = (results[1].data as PricingTier[] | undefined) ?? []
  const events = (results[2].data as QuoteEvent[] | undefined) ?? []
  const meta = results[3].data as QuoteMeta | undefined
  const pack = results[4].data as PackCatalog | undefined
  const crmCustomers = results[5].data as
    | Array<{ id: string; name: string }>
    | undefined

  const owners: QuoteOwnerOption[] = meta?.owners ?? []

  const { customerOptions, labelSuggestions } = useMemo(() => {
    const customers = new Map<string, { value: string; label: string }>()
    const labels = new Map<string, string>()
    for (const account of crmCustomers ?? []) {
      const name = account.name.trim()
      if (name) customers.set(account.id, { value: account.id, label: name })
    }
    for (const name of meta?.customers ?? []) {
      const trimmed = name.trim()
      if (
        trimmed &&
        ![...customers.values()].some(
          (item) => item.label.toLowerCase() === trimmed.toLowerCase()
        )
      ) {
        customers.set(trimmed.toLowerCase(), { value: trimmed, label: trimmed })
      }
    }
    for (const label of meta?.labels ?? []) {
      const trimmed = label.trim()
      if (trimmed) labels.set(trimmed.toLowerCase(), trimmed)
    }
    const current = detail?.quote.customerNameSnapshot?.trim()
    const currentId = detail?.quote.customerCompanyId?.trim()
    if (currentId && current) {
      customers.set(currentId, { value: currentId, label: current })
    } else if (current) {
      customers.set(current.toLowerCase(), { value: current, label: current })
    }
    for (const label of detail?.quote.labels ?? []) {
      const trimmed = label.trim()
      if (trimmed) labels.set(trimmed.toLowerCase(), trimmed)
    }
    return {
      customerOptions: [...customers.values()].sort((a, b) =>
        a.label.localeCompare(b.label)
      ),
      labelSuggestions: [...labels.values()].sort((a, b) => a.localeCompare(b)),
    }
  }, [crmCustomers, detail, meta])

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
