import { z } from "zod"

import { INCOTERMS } from "./incoterms"
import { FREIGHT_LANE_MODES, SERVICE_TYPES } from "./modes"

const optionalText = z.string().trim().nullable()
const optionalAmount = z.string().nullable()

export const freightQuoteDetailsSchema = z.object({
  incoterm: z.enum(INCOTERMS).nullable(),
  commodity: optionalText,
})

export const freightLaneDetailsSchema = z.object({
  originCountry: optionalText,
  originViaName: optionalText,
  originViaCode: optionalText,
  originViaCountry: optionalText,
  destinationCountry: optionalText,
  destinationViaName: optionalText,
  destinationViaCode: optionalText,
  destinationViaCountry: optionalText,
})

export const freightFclDetailsSchema = z.object({
  containerType: optionalText,
  containerQty: z.number().int().positive().nullable(),
  freeDays: z.number().int().nullable(),
  demurrageNotes: optionalText,
})

export const freightAirDetailsSchema = z.object({
  airlineCode: optionalText,
  flightNumber: optionalText,
  chargeableWeightKg: optionalAmount,
  volumeWeightKg: optionalAmount,
  uldType: optionalText,
})

export const freightCartageDetailsSchema = z.object({
  vehicleType: optionalText,
  waitingHours: optionalAmount,
  distanceKm: optionalAmount,
  pickupWindow: optionalText,
})

export const freightCargoDetailsSchema = z.object({
  cargoType: optionalText,
  containerType: optionalText,
  pieces: z.number().int().nullable(),
  weightKg: optionalAmount,
  volumeCbm: optionalAmount,
  chargeableWeightKg: optionalAmount,
  isHazmat: z.boolean(),
  notes: optionalText,
})

export const freightLegDetailsSchema = z.object({
  serviceType: z.enum(SERVICE_TYPES).nullable(),
  inScope: z.boolean(),
  scopeReason: optionalText,
  originName: optionalText,
  originCode: optionalText,
  originCountry: optionalText,
  destinationName: optionalText,
  destinationCode: optionalText,
  destinationCountry: optionalText,
  carrierNameSnapshot: optionalText,
  vendorNameSnapshot: optionalText,
  vendorCompanyId: optionalText,
  sourceRateId: optionalText,
  transitDaysMin: z.number().int().nullable(),
  transitDaysMax: z.number().int().nullable(),
  rateOptionLabel: optionalText,
  rateOptionKind: optionalText,
  isRateAlternative: z.boolean(),
  fcl: freightFclDetailsSchema.nullable(),
  air: freightAirDetailsSchema.nullable(),
  cartage: freightCartageDetailsSchema.nullable(),
})

export const freightLaneModeDetailsSchema = z.object({
  mode: z.enum(FREIGHT_LANE_MODES),
  lane: freightLaneDetailsSchema,
  cargos: z.array(freightCargoDetailsSchema),
  legs: z.array(freightLegDetailsSchema),
})
