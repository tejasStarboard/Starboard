import {
  PATHOLOGY_CLIENT_TYPES,
  PATHOLOGY_RATE_LISTS,
  pathologyLineDetailsSchema,
  pathologyQuoteDetailsSchema,
  type PathologyLineDetails,
  type PathologyQuoteDetails,
} from "./details-schema"

export function emptyPathologyQuoteDetails(): PathologyQuoteDetails {
  return {
    clientType: "hospital",
    rateListId: "walk_in",
    tatSla: "24h",
    paymentTerms: "Net 15",
    specimenRejectionPolicy: "Recollect if unlabeled or clotted",
  }
}

export function readPathologyQuoteDetails(
  value: unknown
): PathologyQuoteDetails {
  const parsed = pathologyQuoteDetailsSchema.safeParse(value)
  if (parsed.success) return parsed.data
  return emptyPathologyQuoteDetails()
}

export function readPathologyLineDetails(value: unknown): PathologyLineDetails {
  const parsed = pathologyLineDetailsSchema.safeParse(value)
  if (parsed.success) return parsed.data
  return {
    catalogKind: "test",
    catalogId: null,
    department: null,
    specimen: null,
    container: null,
    tat: null,
  }
}

export function isPathologyClientType(
  value: string | null | undefined
): value is (typeof PATHOLOGY_CLIENT_TYPES)[number] {
  return PATHOLOGY_CLIENT_TYPES.includes(
    value as (typeof PATHOLOGY_CLIENT_TYPES)[number]
  )
}

export function isPathologyRateListId(
  value: string | null | undefined
): value is (typeof PATHOLOGY_RATE_LISTS)[number] {
  return PATHOLOGY_RATE_LISTS.includes(
    value as (typeof PATHOLOGY_RATE_LISTS)[number]
  )
}
