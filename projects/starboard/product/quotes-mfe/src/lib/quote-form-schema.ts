import {
  COMPANY_TYPES,
  INCOTERMS,
  optionValues,
  QUOTE_LIST_MODES,
} from "@workspace/quotes"
import { z } from "zod"

import { CARGO_TYPES } from "@/lib/freight/cargo"

export { CURRENCIES, DIRECTIONS, FREQUENCIES } from "@/lib/freight/commercial"
export { FCL_CONTAINER_TYPES } from "@/lib/freight/containers"
export { CARGO_TYPES, createEmptyCargoItem } from "@/lib/freight/cargo"
export { createEmptyLane, laneTabLabel } from "@/lib/freight/lanes"
export { buildSavePayload, quoteDetailToFormValues } from "@/lib/freight/draft"

const companyTypeValues = optionValues(COMPANY_TYPES)
const serviceTypeValues = optionValues(QUOTE_LIST_MODES)
const incotermValues = INCOTERMS

const amountString = z
  .string()
  .trim()
  .refine((value) => value === "" || Number.isFinite(Number(value)), {
    message: "Enter a valid amount",
  })

const optionalDateString = z
  .string()
  .refine((value) => value === "" || !Number.isNaN(Date.parse(value)), {
    message: "Enter a valid date",
  })

const fclContainerSchema = z.object({
  containerType: z.string(),
  qty: z.number().int().positive(),
  weightKg: amountString,
})

const cargoItemSchema = z.object({
  id: z.string(),
  cargoType: z.enum(CARGO_TYPES),
  pieces: z.string(),
  weightKg: amountString,
  lengthCm: amountString,
  widthCm: amountString,
  heightCm: amountString,
  volumeCbm: amountString,
  isHazmat: z.boolean(),
  isStackable: z.boolean(),
  isFragile: z.boolean(),
  prePalletized: z.boolean(),
})

const laneDraftSchema = z.object({
  key: z.string(),
  primaryServiceType: z.enum(serviceTypeValues),
  origin: z.string(),
  originVia: z.string(),
  destination: z.string(),
  destinationVia: z.string(),
  containers: z.array(fclContainerSchema),
  cargos: z.array(cargoItemSchema),
  freightBuy: amountString,
  freightSell: amountString,
  inScope: z.boolean(),
})

export const quoteDraftFormSchema = z
  .object({
    customerName: z.string(),
    customerCompanyId: z.string(),
    companyType: z.union([z.enum(companyTypeValues), z.literal("")]),
    validFrom: optionalDateString,
    validTo: optionalDateString,
    incoterm: z.union([z.enum(incotermValues), z.literal("")]),
    direction: z.union([z.enum(["export", "import"]), z.literal("")]),
    displayCurrency: z.string().min(1),
    frequency: z.enum(["once", "weekly", "biweekly"]),
    pricingTierId: z.string(),
    labels: z.array(z.string().trim().min(1).max(64)).max(20),
    lanes: z.array(laneDraftSchema).min(1),
  })
  .superRefine((value, ctx) => {
    if (
      value.validFrom &&
      value.validTo &&
      Date.parse(value.validFrom) > Date.parse(value.validTo)
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["validTo"],
        message: "Must be on or after the start date",
      })
    }
    value.lanes.forEach((lane, index) => {
      if (lane.primaryServiceType === "fcl" && lane.containers.length === 0) {
        ctx.addIssue({
          code: "custom",
          path: ["lanes", index, "containers"],
          message: "Add at least one container type",
        })
      }
    })
  })

export type QuoteDraftFormValues = z.infer<typeof quoteDraftFormSchema>
export type LaneDraftValues = QuoteDraftFormValues["lanes"][number]
export type CargoDraftValues = LaneDraftValues["cargos"][number]
