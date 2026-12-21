import { FREIGHT_LANE_MODES } from "@workspace/quotes"
import { z } from "zod"

const optionalText = z
  .string()
  .trim()
  .nullable()
  .transform((value) => (value ? value : null))

const rowCurrency = z.string().trim().optional().default("")

export const freightEquipmentCostSchema = z.object({
  equipmentType: z.string().trim().min(1),
  currency: rowCurrency,
  buyAmount: z.string().trim(),
  calcMethod: z.enum(["flat", "per_unit"]),
})

export const freightContractChargeSchema = z.object({
  name: z.string().trim().min(1),
  kind: z.string().trim().min(1),
  currency: rowCurrency,
  buyAmount: z.string().trim(),
  calcMethod: z.string().trim().min(1),
  equipmentType: optionalText,
})

export const freightContractRateSchema = z.object({
  id: z.string().trim().min(1),
  origin: z.string().trim(),
  destination: z.string().trim(),
  viaPorts: z.array(z.string().trim()).default([]),
  transitDaysMin: z.number().int().nullable(),
  transitDaysMax: z.number().int().nullable(),
  isActive: z.boolean().default(true),
  equipment: z.array(freightEquipmentCostSchema),
  charges: z.array(freightContractChargeSchema),
})

export const freightRateContractDetailsSchema = z.object({
  contractNumber: optionalText,
  carrierName: z.string().trim(),
  vendorName: optionalText,
  mode: z.enum(FREIGHT_LANE_MODES),
  currency: z.string().trim().min(1),
  rates: z.array(freightContractRateSchema),
})
