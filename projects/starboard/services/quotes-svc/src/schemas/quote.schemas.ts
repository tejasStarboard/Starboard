import { COMPANY_TYPES, optionValues, QUOTE_STATUSES } from "@workspace/quotes"
import { fxRateTableSchema } from "@workspace/fx"
import { z } from "zod"

const optionalText = z.string().trim().nullable().optional()
const amountInput = z.union([z.string(), z.number(), z.null()]).optional()
const companyTypeValues = optionValues(COMPANY_TYPES)
const optionalCompanyType = z.enum(companyTypeValues).nullable().optional()

export const chargeLineSchema = z.object({
  sortOrder: z.number().int().nonnegative().default(0),
  code: optionalText,
  name: z.string().trim().min(1),
  kind: z.string().trim().optional(),
  currency: z.string().trim().min(1).default("USD"),
  buyAmount: amountInput,
  sellAmount: amountInput,
  quantity: amountInput,
  unit: optionalText,
  calcMethod: z.string().trim().optional(),
  isBaseFreight: z.boolean().optional(),
  includedInTotal: z.boolean().optional(),
  containerType: optionalText,
  fromRate: z.boolean().optional(),
  marginMode: z.enum(["percentage", "amount"]).nullable().optional(),
  marginValue: amountInput,
  marginSource: z.enum(["tier", "user", "manual"]).nullable().optional(),
  pricingTierId: optionalText,
  sourceChargeId: optionalText,
})

export const cargoSchema = z.object({
  cargoType: optionalText,
  containerType: optionalText,
  pieces: z.number().int().nullable().optional(),
  weightKg: amountInput,
  volumeCbm: amountInput,
  chargeableWeightKg: amountInput,
  isHazmat: z.boolean().optional(),
  notes: optionalText,
})

export const legFclSchema = z.object({
  containerType: optionalText,
  containerQty: z.number().int().positive().nullable().optional(),
  freeDays: z.number().int().nullable().optional(),
  demurrageNotes: optionalText,
})

export const legAirSchema = z.object({
  airlineCode: optionalText,
  flightNumber: optionalText,
  chargeableWeightKg: amountInput,
  volumeWeightKg: amountInput,
  uldType: optionalText,
})

export const legCartageSchema = z.object({
  vehicleType: optionalText,
  waitingHours: amountInput,
  distanceKm: amountInput,
  pickupWindow: optionalText,
})

export const legSchema = z.object({
  sortOrder: z.number().int().nonnegative().default(0),
  serviceType: optionalText,
  inScope: z.boolean().optional(),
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
  transitDaysMin: z.number().int().nullable().optional(),
  transitDaysMax: z.number().int().nullable().optional(),
  rateOptionLabel: optionalText,
  rateOptionKind: optionalText,
  isRateAlternative: z.boolean().optional(),
  chargeLines: z.array(chargeLineSchema).default([]),
  fcl: legFclSchema.nullable().optional(),
  air: legAirSchema.nullable().optional(),
  cartage: legCartageSchema.nullable().optional(),
})

export const laneSchema = z.object({
  sortOrder: z.number().int().nonnegative().default(0),
  primaryServiceType: optionalText,
  originName: optionalText,
  originCode: optionalText,
  originCountry: optionalText,
  originViaName: optionalText,
  originViaCode: optionalText,
  originViaCountry: optionalText,
  destinationName: optionalText,
  destinationCode: optionalText,
  destinationCountry: optionalText,
  destinationViaName: optionalText,
  destinationViaCode: optionalText,
  destinationViaCountry: optionalText,
  cargos: z.array(cargoSchema).default([]),
  legs: z.array(legSchema).default([]),
})

export const createQuoteSchema = z.object({
  subject: optionalText,
  source: z.enum(["manual", "email"]).optional(),
  customerCompanyId: optionalText,
  customerNameSnapshot: optionalText,
  customerEmailSnapshot: optionalText,
  displayCurrency: z.string().trim().min(1).optional(),
  incoterm: optionalText,
})

export const internalCreateRfqSchema = z.object({
  orgId: z.string().trim().min(1),
  userId: z.string().trim().min(1),
  subject: optionalText,
  customerNameSnapshot: optionalText,
  customerEmailSnapshot: optionalText,
  displayCurrency: z.string().trim().min(1).optional(),
})

const optionalDateInput = z
  .union([z.string().trim(), z.null()])
  .optional()
  .refine(
    (value) =>
      value == null || value === "" || !Number.isNaN(Date.parse(value)),
    { message: "Enter a valid date" }
  )

export const saveQuoteSchema = z.object({
  subject: optionalText,
  incoterm: optionalText,
  commodity: optionalText,
  displayCurrency: z.string().trim().min(1).optional(),
  validFrom: optionalDateInput,
  validTo: optionalDateInput,
  customerCompanyId: optionalText,
  customerNameSnapshot: optionalText,
  customerEmailSnapshot: optionalText,
  customerCompanyType: optionalCompanyType,
  labels: z.array(z.string().trim().min(1).max(64)).max(20).optional(),
  lanes: z.array(laneSchema).default([]),
  chargeLines: z.array(chargeLineSchema).default([]),
  /** Exchange rates the user was looking at when saving. */
  fxRates: fxRateTableSchema.nullish(),
})

export const setOutcomeSchema = z.object({
  status: z.enum(["won", "loss", "expired"]),
  reason: optionalText,
})

export const setStatusSchema = z.object({
  status: z.enum(QUOTE_STATUSES),
})

export const setOwnerSchema = z.object({
  ownerUserId: z.string().trim().min(1).nullable(),
})

export type CreateQuoteBody = z.infer<typeof createQuoteSchema>
export type SaveQuoteBody = z.infer<typeof saveQuoteSchema>
export type SetOutcomeBody = z.infer<typeof setOutcomeSchema>
export type SetStatusBody = z.infer<typeof setStatusSchema>
export type SetOwnerBody = z.infer<typeof setOwnerSchema>
export type ChargeLineBody = z.infer<typeof chargeLineSchema>
export type CargoBody = z.infer<typeof cargoSchema>
export type LegBody = z.infer<typeof legSchema>
export type LaneBody = z.infer<typeof laneSchema>

function toFixedString(
  value: string | number | null | undefined,
  digits: number
): string | null {
  if (value == null) return null
  if (typeof value === "number") {
    return Number.isFinite(value) ? value.toFixed(digits) : null
  }
  const trimmed = value.trim()
  if (!trimmed) return null
  const n = Number(trimmed)
  return Number.isFinite(n) ? n.toFixed(digits) : trimmed
}

export function toAmountString(
  value: string | number | null | undefined
): string | null {
  return toFixedString(value, 4)
}

export function toQuantityString(
  value: string | number | null | undefined
): string | null {
  if (value == null) return null
  if (typeof value === "number") {
    return Number.isFinite(value) ? String(Math.round(value)) : null
  }
  const trimmed = value.trim()
  if (!trimmed) return null
  const n = Number(trimmed)
  return Number.isFinite(n) ? String(Math.round(n)) : trimmed
}

export function toWeightString(
  value: string | number | null | undefined
): string | null {
  return toFixedString(value, 3)
}

export function mapChargeLineBody(line: ChargeLineBody) {
  return {
    sortOrder: line.sortOrder,
    code: line.code ?? null,
    name: line.name,
    kind: line.kind ?? "surcharge",
    currency: line.currency,
    buyAmount: toAmountString(line.buyAmount),
    sellAmount: toAmountString(line.sellAmount),
    quantity: toQuantityString(line.quantity),
    unit: line.unit ?? null,
    calcMethod: line.calcMethod ?? "flat",
    isBaseFreight: line.isBaseFreight ?? false,
    includedInTotal: line.includedInTotal ?? true,
    containerType: line.containerType ?? null,
    fromRate: line.fromRate ?? false,
    marginMode: line.marginMode ?? null,
    marginValue: toAmountString(line.marginValue),
    marginSource: line.marginSource ?? null,
    pricingTierId: line.pricingTierId ?? null,
    sourceChargeId: line.sourceChargeId ?? null,
  }
}

export function mapCargoBody(cargo: CargoBody) {
  return {
    cargoType: cargo.cargoType ?? null,
    containerType: cargo.containerType ?? null,
    pieces: cargo.pieces ?? null,
    weightKg: toWeightString(cargo.weightKg),
    volumeCbm: toAmountString(cargo.volumeCbm),
    chargeableWeightKg: toWeightString(cargo.chargeableWeightKg),
    isHazmat: cargo.isHazmat ?? false,
    notes: cargo.notes ?? null,
  }
}

export function mapLegBody(leg: LegBody) {
  return {
    sortOrder: leg.sortOrder,
    serviceType: leg.serviceType ?? null,
    inScope: leg.inScope ?? true,
    scopeReason: leg.scopeReason ?? null,
    originName: leg.originName ?? null,
    originCode: leg.originCode ?? null,
    originCountry: leg.originCountry ?? null,
    destinationName: leg.destinationName ?? null,
    destinationCode: leg.destinationCode ?? null,
    destinationCountry: leg.destinationCountry ?? null,
    carrierNameSnapshot: leg.carrierNameSnapshot ?? null,
    vendorNameSnapshot: leg.vendorNameSnapshot ?? null,
    vendorCompanyId: leg.vendorCompanyId ?? null,
    sourceRateId: leg.sourceRateId ?? null,
    transitDaysMin: leg.transitDaysMin ?? null,
    transitDaysMax: leg.transitDaysMax ?? null,
    rateOptionLabel: leg.rateOptionLabel ?? null,
    rateOptionKind: leg.rateOptionKind ?? null,
    isRateAlternative: leg.isRateAlternative ?? false,
    chargeLines: leg.chargeLines.map((line) => {
      const mapped = mapChargeLineBody(line)
      return leg.isRateAlternative
        ? { ...mapped, includedInTotal: false }
        : mapped
    }),
    fcl: leg.fcl
      ? {
          containerType: leg.fcl.containerType ?? null,
          containerQty: leg.fcl.containerQty ?? null,
          freeDays: leg.fcl.freeDays ?? null,
          demurrageNotes: leg.fcl.demurrageNotes ?? null,
        }
      : null,
    air: leg.air
      ? {
          airlineCode: leg.air.airlineCode ?? null,
          flightNumber: leg.air.flightNumber ?? null,
          chargeableWeightKg: toWeightString(leg.air.chargeableWeightKg),
          volumeWeightKg: toWeightString(leg.air.volumeWeightKg),
          uldType: leg.air.uldType ?? null,
        }
      : null,
    cartage: leg.cartage
      ? {
          vehicleType: leg.cartage.vehicleType ?? null,
          waitingHours: toAmountString(leg.cartage.waitingHours),
          distanceKm: toAmountString(leg.cartage.distanceKm),
          pickupWindow: leg.cartage.pickupWindow ?? null,
        }
      : null,
  }
}

export function mapLaneBody(lane: LaneBody) {
  return {
    sortOrder: lane.sortOrder,
    primaryServiceType: lane.primaryServiceType ?? null,
    originName: lane.originName ?? null,
    originCode: lane.originCode ?? null,
    originCountry: lane.originCountry ?? null,
    originViaName: lane.originViaName ?? null,
    originViaCode: lane.originViaCode ?? null,
    originViaCountry: lane.originViaCountry ?? null,
    destinationName: lane.destinationName ?? null,
    destinationCode: lane.destinationCode ?? null,
    destinationCountry: lane.destinationCountry ?? null,
    destinationViaName: lane.destinationViaName ?? null,
    destinationViaCode: lane.destinationViaCode ?? null,
    destinationViaCountry: lane.destinationViaCountry ?? null,
    cargos: lane.cargos.map(mapCargoBody),
    legs: lane.legs.map(mapLegBody),
  }
}
