import { z } from "zod"

import { toAmountString } from "./quote.schemas"

const optionalText = z.string().trim().nullable().optional()

export const createPricingTierSchema = z.object({
  name: z.string().trim().min(1),
  isGlobalDefault: z.boolean().optional(),
  marginMode: z.enum(["percentage", "amount"]).optional(),
  marginValue: z.union([z.string(), z.number()]),
  minMarginPct: z.union([z.string(), z.number(), z.null()]).optional(),
  maxMarginPct: z.union([z.string(), z.number(), z.null()]).optional(),
  currency: z.string().trim().min(1).optional(),
})

export const updatePricingTierSchema = z
  .object({
    name: z.string().trim().min(1).optional(),
    isGlobalDefault: z.boolean().optional(),
    marginMode: z.enum(["percentage", "amount"]).optional(),
    marginValue: z.union([z.string(), z.number()]).optional(),
    minMarginPct: z.union([z.string(), z.number(), z.null()]).optional(),
    maxMarginPct: z.union([z.string(), z.number(), z.null()]).optional(),
    currency: z.string().trim().min(1).optional(),
  })
  .refine((value) => Object.keys(value).length > 0, {
    message: "No changes to save",
  })

export const applyPricingTierSchema = z.object({
  pricingTierId: optionalText,
})

export type CreatePricingTierBody = z.infer<typeof createPricingTierSchema>
export type UpdatePricingTierBody = z.infer<typeof updatePricingTierSchema>
export type ApplyPricingTierBody = z.infer<typeof applyPricingTierSchema>

export function mapCreatePricingTierBody(
  orgId: string,
  body: CreatePricingTierBody
) {
  return {
    orgId,
    name: body.name,
    isGlobalDefault: body.isGlobalDefault ?? false,
    marginMode: body.marginMode ?? "percentage",
    marginValue: toAmountString(body.marginValue) ?? "10.0000",
    minMarginPct: toAmountString(body.minMarginPct),
    maxMarginPct: toAmountString(body.maxMarginPct),
    currency: body.currency ?? "USD",
  }
}

export function mapUpdatePricingTierBody(body: UpdatePricingTierBody) {
  return {
    ...(body.name !== undefined ? { name: body.name } : {}),
    ...(body.isGlobalDefault !== undefined
      ? { isGlobalDefault: body.isGlobalDefault }
      : {}),
    ...(body.marginMode !== undefined ? { marginMode: body.marginMode } : {}),
    ...(body.marginValue !== undefined
      ? { marginValue: toAmountString(body.marginValue) ?? "10.0000" }
      : {}),
    ...(body.minMarginPct !== undefined
      ? { minMarginPct: toAmountString(body.minMarginPct) }
      : {}),
    ...(body.maxMarginPct !== undefined
      ? { maxMarginPct: toAmountString(body.maxMarginPct) }
      : {}),
    ...(body.currency !== undefined ? { currency: body.currency } : {}),
  }
}
