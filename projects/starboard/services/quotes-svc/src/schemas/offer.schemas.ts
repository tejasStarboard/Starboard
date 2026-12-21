import { z } from "zod"

import { toAmountString, toQuantityString } from "./quote.schemas"

const optionalText = z.string().trim().nullable().optional()
const amountInput = z.union([z.string(), z.number(), z.null()]).optional()

export const offerChargeLineSchema = z.object({
  name: z.string().trim().min(1),
  kind: z.string().trim().optional(),
  code: optionalText,
  currency: z.string().trim().min(1).default("USD"),
  buyAmount: z.union([z.string(), z.number()]),
  sellAmount: amountInput,
  quantity: amountInput,
  unit: optionalText,
  isBaseFreight: z.boolean().optional(),
  sourceChargeId: optionalText,
})

export const applyOfferSchema = z.object({
  source: z.enum(["rate", "network"]),
  sourceRateId: z.string().trim().min(1),
  carrierName: optionalText,
  vendorName: optionalText,
  originName: optionalText,
  destinationName: optionalText,
  transitDaysMin: z.number().int().nullable().optional(),
  transitDaysMax: z.number().int().nullable().optional(),
  chargeLines: z.array(offerChargeLineSchema).min(1),
})

export type ApplyOfferBody = z.infer<typeof applyOfferSchema>

export function mapOfferChargeLines(body: ApplyOfferBody) {
  return body.chargeLines.map((line, index) => ({
    sortOrder: index,
    code: line.code ?? null,
    name: line.name,
    kind: line.kind ?? (line.isBaseFreight ? "freight" : "surcharge"),
    currency: line.currency,
    buyAmount: toAmountString(line.buyAmount),
    sellAmount: toAmountString(line.sellAmount),
    quantity: toQuantityString(line.quantity),
    unit: line.unit ?? null,
    calcMethod: line.quantity != null ? "per_unit" : "flat",
    isBaseFreight: line.isBaseFreight ?? false,
    includedInTotal: true,
    marginMode: null,
    marginValue: null,
    marginSource: null,
    pricingTierId: null,
    sourceChargeId: line.sourceChargeId ?? null,
  }))
}
