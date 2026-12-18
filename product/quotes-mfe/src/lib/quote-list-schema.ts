import {
  COMPANY_TYPES,
  QUOTE_LIST_MODES,
  QUOTE_STATUSES,
} from "@workspace/quotes"
import { z } from "zod"

const companyTypeValues = COMPANY_TYPES.map((t) => t.value) as [
  (typeof COMPANY_TYPES)[number]["value"],
  ...(typeof COMPANY_TYPES)[number]["value"][],
]

const modeValues = QUOTE_LIST_MODES.map((m) => m.value) as [
  (typeof QUOTE_LIST_MODES)[number]["value"],
  ...(typeof QUOTE_LIST_MODES)[number]["value"][],
]

const statusValues = QUOTE_STATUSES as unknown as [
  (typeof QUOTE_STATUSES)[number],
  ...(typeof QUOTE_STATUSES)[number][],
]

const optionalDateString = z
  .string()
  .refine((value) => value === "" || !Number.isNaN(Date.parse(value)), {
    message: "Enter a valid date",
  })

export const quoteListFiltersSchema = z
  .object({
    q: z.string(),
    customer: z.string(),
    ownerUserId: z.string(),
    mode: z.array(z.enum(modeValues)),
    status: z.array(z.enum(statusValues)),
    companyType: z.array(z.enum(companyTypeValues)),
    createdFrom: optionalDateString,
    createdTo: optionalDateString,
    origin: z.string(),
    destination: z.string(),
    pol: z.string(),
    pod: z.string(),
    expiringFrom: optionalDateString,
    expiringTo: optionalDateString,
  })
  .superRefine((value, ctx) => {
    if (
      value.createdFrom &&
      value.createdTo &&
      Date.parse(value.createdFrom) > Date.parse(value.createdTo)
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["createdTo"],
        message: "Must be on or after the start date",
      })
    }
    if (
      value.expiringFrom &&
      value.expiringTo &&
      Date.parse(value.expiringFrom) > Date.parse(value.expiringTo)
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["expiringTo"],
        message: "Must be on or after the start date",
      })
    }
  })

export type QuoteListFilterValues = z.infer<typeof quoteListFiltersSchema>

function toDateInputValue(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, "0")
  const day = String(date.getDate()).padStart(2, "0")
  return `${year}-${month}-${day}`
}

/** Created At default: one month ending today (e.g. 2026-11-15 → 2026-12-15). */
export function defaultCreatedAtRange(now = new Date()): {
  createdFrom: string
  createdTo: string
} {
  const createdTo = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const createdFrom = new Date(createdTo)
  createdFrom.setMonth(createdFrom.getMonth() - 1)
  return {
    createdFrom: toDateInputValue(createdFrom),
    createdTo: toDateInputValue(createdTo),
  }
}

export function createEmptyQuoteListFilters(): QuoteListFilterValues {
  return {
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
  }
}

export function defaultQuoteListFilters(
  now = new Date()
): QuoteListFilterValues {
  return {
    ...createEmptyQuoteListFilters(),
    ...defaultCreatedAtRange(now),
  }
}

export function countActiveFilters(filters: QuoteListFilterValues): number {
  return Object.values(filters).filter((value) => {
    if (Array.isArray(value)) return value.length > 0
    return typeof value === "string" && value.trim().length > 0
  }).length
}
