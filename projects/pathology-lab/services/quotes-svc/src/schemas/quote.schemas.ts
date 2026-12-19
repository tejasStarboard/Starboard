import {
  PATHOLOGY_CLIENT_TYPES,
  PATHOLOGY_RATE_LISTS,
  pathologyLineDetailsSchema,
} from "@pathology-lab/quotes"
import { z } from "zod"

const optionalText = z.string().trim().nullable().optional()
const amountInput = z.union([z.string(), z.number(), z.null()]).optional()

export const createQuoteSchema = z.object({
  customerNameSnapshot: optionalText,
})

export const saveQuoteSchema = z.object({
  customerNameSnapshot: z.string().trim().nullable(),
  customerEmailSnapshot: optionalText,
  displayCurrency: z.string().trim().min(1).default("USD"),
  validTo: optionalText,
  details: z.object({
    clientType: z.enum(PATHOLOGY_CLIENT_TYPES).nullable(),
    rateListId: z.enum(PATHOLOGY_RATE_LISTS).nullable(),
    tatSla: z.string().trim().nullable(),
    paymentTerms: z.string().trim().nullable(),
    specimenRejectionPolicy: z.string().trim().nullable(),
  }),
  chargeLines: z.array(
    z.object({
      code: optionalText,
      name: z.string().trim().min(1),
      kind: z.string().trim().min(1),
      buyAmount: amountInput,
      sellAmount: amountInput,
      details: pathologyLineDetailsSchema,
    })
  ),
})

export const addCatalogLineSchema = z.object({
  kind: z.enum(["test", "panel", "surcharge"]),
  catalogId: z.string().trim().min(1),
  rateListId: z.enum(PATHOLOGY_RATE_LISTS).nullable().optional(),
})
