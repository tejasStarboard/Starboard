import { z } from "zod"

export const PATHOLOGY_CLIENT_TYPES = [
  "hospital",
  "clinic",
  "corporate",
  "collection_centre",
  "referring_doctor",
] as const

export const PATHOLOGY_RATE_LISTS = [
  "walk_in",
  "referral",
  "corporate",
  "client",
] as const

export type PathologyClientType = (typeof PATHOLOGY_CLIENT_TYPES)[number]
export type PathologyRateListId = (typeof PATHOLOGY_RATE_LISTS)[number]

const optionalText = z.string().trim().nullable()

export const pathologyQuoteDetailsSchema = z.object({
  clientType: z.enum(PATHOLOGY_CLIENT_TYPES).nullable(),
  rateListId: z.enum(PATHOLOGY_RATE_LISTS).nullable(),
  tatSla: optionalText,
  paymentTerms: optionalText,
  specimenRejectionPolicy: optionalText,
})

export const pathologyLineDetailsSchema = z.object({
  catalogKind: z.enum(["test", "panel", "surcharge", "stain", "send_out"]),
  catalogId: optionalText,
  department: optionalText,
  specimen: optionalText,
  container: optionalText,
  tat: optionalText,
  memberTestIds: z.array(z.string()).optional(),
})

export type PathologyQuoteDetails = z.infer<typeof pathologyQuoteDetailsSchema>
export type PathologyLineDetails = z.infer<typeof pathologyLineDetailsSchema>
