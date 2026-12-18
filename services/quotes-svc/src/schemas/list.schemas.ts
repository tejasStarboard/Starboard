import {
  COMPANY_TYPES,
  QUOTE_LIST_MODES,
  QUOTE_STATUSES,
} from "@workspace/quotes"
import { z } from "zod"

const optionalText = z.string().trim().min(1).optional()
const companyTypeValues = COMPANY_TYPES.map((t) => t.value) as [
  (typeof COMPANY_TYPES)[number]["value"],
  ...(typeof COMPANY_TYPES)[number]["value"][],
]
const statusValues = QUOTE_STATUSES as unknown as [
  (typeof QUOTE_STATUSES)[number],
  ...(typeof QUOTE_STATUSES)[number][],
]
const modeValues = QUOTE_LIST_MODES.map((m) => m.value) as [
  (typeof QUOTE_LIST_MODES)[number]["value"],
  ...(typeof QUOTE_LIST_MODES)[number]["value"][],
]

function optionalDate() {
  return z
    .string()
    .trim()
    .optional()
    .transform((value) => {
      if (!value) return undefined
      const date = new Date(value)
      if (Number.isNaN(date.getTime())) {
        throw new Error("invalid_date")
      }
      return date
    })
}

/** Comma-separated or repeated query values → unique non-empty list. */
function csvEnumList<T extends string>(values: readonly [T, ...T[]]) {
  const allowed = new Set<string>(values)
  return z
    .union([z.string(), z.array(z.string())])
    .optional()
    .transform((raw) => {
      if (raw == null) return undefined
      const parts = (Array.isArray(raw) ? raw : [raw])
        .flatMap((part) => part.split(","))
        .map((part) => part.trim())
        .filter(Boolean)
      const unique = [...new Set(parts)].filter((part) => allowed.has(part))
      return unique.length > 0 ? (unique as T[]) : undefined
    })
}

export const listQuotesQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).optional(),
  offset: z.coerce.number().int().min(0).optional(),
  /** Search quote number or short id. */
  q: optionalText,
  customer: optionalText,
  ownerUserId: optionalText,
  mode: csvEnumList(modeValues),
  status: csvEnumList(statusValues),
  companyType: csvEnumList(companyTypeValues),
  createdFrom: optionalDate(),
  createdTo: optionalDate(),
  origin: optionalText,
  destination: optionalText,
  pol: optionalText,
  pod: optionalText,
  expiringFrom: optionalDate(),
  expiringTo: optionalDate(),
})

export type ListQuotesQuery = z.infer<typeof listQuotesQuerySchema>
