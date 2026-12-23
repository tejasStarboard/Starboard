import type { QuoteListFilters } from "@/lib/quotes-api.types"

export const quoteKeys = {
  all: ["quotes"] as const,
  list: (filters: QuoteListFilters) =>
    [...quoteKeys.all, "list", filters] as const,
  boardColumn: (filters: QuoteListFilters, status: string) =>
    [...quoteKeys.all, "board", filters, status] as const,
  detail: (quoteId: string) => [...quoteKeys.all, "detail", quoteId] as const,
  events: (quoteId: string) => [...quoteKeys.all, "events", quoteId] as const,
  history: (quoteId: string) => [...quoteKeys.all, "history", quoteId] as const,
  historyAt: (quoteId: string, historyId: string) =>
    [...quoteKeys.all, "history", quoteId, historyId] as const,
  tiers: () => [...quoteKeys.all, "tiers"] as const,
  meta: () => [...quoteKeys.all, "meta"] as const,
  customerSearch: (query: string) =>
    [...quoteKeys.all, "customers", query] as const,
  crmCustomers: () => ["crm", "accounts", "customer"] as const,
  rateRequests: (quoteId: string) => ["crm", "rate-requests", quoteId] as const,
  pack: () => [...quoteKeys.all, "pack"] as const,
  fxRates: (base: string) => ["fx-rates", base] as const,
  defaultTemplate: () => [...quoteKeys.all, "templates", "default"] as const,
  sections: () => [...quoteKeys.all, "templates", "sections"] as const,
  company: () => ["settings", "company"] as const,
  locationSearch: (query: string) =>
    ["geodata", "locations", "search", query] as const,
  locationByCode: (code: string) =>
    ["geodata", "locations", "code", code] as const,
  portCode: (value: string) =>
    ["geodata", "locations", "port-code", value.trim().toLowerCase()] as const,
  placeAutocomplete: (query: string) =>
    ["geodata", "places", "autocomplete", query] as const,
  rateOffers: (input: {
    origin: string | null
    destination: string | null
    spot: boolean
  }) => ["quotes", "rate-offers", input] as const,
}
