import { z } from "zod"

import {
  defaultQuoteListFilters,
  quoteListFiltersSchema,
  type QuoteListFilterValues,
} from "@/lib/quote-list-schema"

const csv = z
  .union([z.string(), z.array(z.string())])
  .optional()
  .transform((value) => {
    if (value == null || value === "") return []
    if (Array.isArray(value))
      return value.map((item) => item.trim()).filter(Boolean)
    return value
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean)
  })

export const quoteListSearchSchema = z.object({
  q: z.string().optional(),
  customer: z.string().optional(),
  ownerUserId: z.string().optional(),
  mode: csv,
  status: csv,
  companyType: csv,
  createdFrom: z.string().optional(),
  createdTo: z.string().optional(),
  origin: z.string().optional(),
  destination: z.string().optional(),
  pol: z.string().optional(),
  pod: z.string().optional(),
  expiringFrom: z.string().optional(),
  expiringTo: z.string().optional(),
  page: z.coerce.number().int().min(0).optional(),
  layout: z.enum(["list", "board"]).optional(),
  cleared: z.coerce.boolean().optional(),
})

export type QuoteListSearch = z.infer<typeof quoteListSearchSchema>

export function filtersFromSearch(
  search: QuoteListSearch,
  now = new Date()
): QuoteListFilterValues {
  const defaults = defaultQuoteListFilters(now)
  if (search.cleared) {
    const empty = quoteListFiltersSchema.safeParse({
      ...defaults,
      q: "",
      customer: "",
      ownerUserId: "",
      mode: [],
      status: [],
      companyType: [],
      createdFrom: "",
      createdTo: "",
      origin: "",
      destination: "",
      pol: "",
      pod: "",
      expiringFrom: "",
      expiringTo: "",
    })
    return empty.success ? empty.data : defaults
  }
  const hasSearch = Object.keys(search).some(
    (key) => key !== "page" && key !== "layout" && key !== "cleared"
  )
  const parsed = quoteListFiltersSchema.safeParse({
    ...defaults,
    ...(!hasSearch
      ? {}
      : {
          q: search.q ?? "",
          customer: search.customer ?? "",
          ownerUserId: search.ownerUserId ?? "",
          mode: search.mode ?? [],
          status: search.status ?? [],
          companyType: search.companyType ?? [],
          createdFrom: search.createdFrom ?? "",
          createdTo: search.createdTo ?? "",
          origin: search.origin ?? "",
          destination: search.destination ?? "",
          pol: search.pol ?? "",
          pod: search.pod ?? "",
          expiringFrom: search.expiringFrom ?? "",
          expiringTo: search.expiringTo ?? "",
        }),
  })
  return parsed.success ? parsed.data : defaults
}

export function searchFromFilters(
  filters: QuoteListFilterValues,
  extras: { page?: number; layout?: "list" | "board"; cleared?: boolean } = {}
): QuoteListSearch {
  return {
    q: filters.q || undefined,
    customer: filters.customer || undefined,
    ownerUserId: filters.ownerUserId || undefined,
    mode: filters.mode.length ? filters.mode : undefined,
    status: filters.status.length ? filters.status : undefined,
    companyType: filters.companyType.length ? filters.companyType : undefined,
    createdFrom: filters.createdFrom || undefined,
    createdTo: filters.createdTo || undefined,
    origin: filters.origin || undefined,
    destination: filters.destination || undefined,
    pol: filters.pol || undefined,
    pod: filters.pod || undefined,
    expiringFrom: filters.expiringFrom || undefined,
    expiringTo: filters.expiringTo || undefined,
    page: extras.page && extras.page > 0 ? extras.page : undefined,
    layout: extras.layout,
    cleared: extras.cleared ? true : undefined,
  }
}
