import type { JsonObject } from "@workspace/module-kit"
import {
  freightCargoDetailsSchema,
  freightLaneDetailsSchema,
  freightLegDetailsSchema,
  freightQuoteDetailsSchema,
  type FreightCargoDetails,
  type FreightLaneDetails,
  type FreightLegDetails,
  type FreightQuoteDetails,
} from "@workspace/quotes"

import { toQuantityString, toWeightString } from "../schemas/quote.schemas"

function text(value: unknown): string | null {
  return typeof value === "string" && value.trim() ? value : null
}

function amount(value: unknown): string | null {
  if (typeof value === "string" && value.trim()) return value
  if (typeof value === "number" && Number.isFinite(value)) return String(value)
  return null
}

function weight(value: unknown): string | null {
  if (typeof value === "string" || typeof value === "number") {
    return toWeightString(value)
  }
  return null
}

function intOrNull(value: unknown): number | null {
  return typeof value === "number" && Number.isInteger(value) ? value : null
}

export function readQuoteDetails(details: JsonObject): FreightQuoteDetails {
  return freightQuoteDetailsSchema.parse({
    incoterm: text(details.incoterm),
    commodity: text(details.commodity),
  })
}

export type ChargeLineDetails = {
  legId: string | null
  quantity: string | null
  unit: string | null
  calcMethod: string
  isBaseFreight: boolean
  containerType: string | null
  fromRate: boolean
}

export function readChargeLineDetails(details: JsonObject): ChargeLineDetails {
  return {
    legId: text(details.legId),
    quantity: toQuantityString(amount(details.quantity)),
    unit: text(details.unit),
    calcMethod: text(details.calcMethod) ?? "flat",
    isBaseFreight: details.isBaseFreight === true,
    containerType: text(details.containerType),
    fromRate: details.fromRate === true,
  }
}

function asObject(value: unknown): JsonObject | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null
  return value as JsonObject
}

function asObjectArray(value: unknown): JsonObject[] {
  if (!Array.isArray(value)) return []
  return value.flatMap((item) => {
    const object = asObject(item)
    return object ? [object] : []
  })
}

export function readQuoteLanes(details: JsonObject): JsonObject[] {
  return asObjectArray(details.lanes)
}

export function readLaneCargos(lane: JsonObject): JsonObject[] {
  return asObjectArray(lane.cargos)
}

export function readLaneLegs(lane: JsonObject): JsonObject[] {
  return asObjectArray(lane.legs)
}

export function readLaneDetails(details: JsonObject): FreightLaneDetails {
  return freightLaneDetailsSchema.parse({
    originCountry: text(details.originCountry),
    originViaName: text(details.originViaName),
    originViaCode: text(details.originViaCode),
    originViaCountry: text(details.originViaCountry),
    destinationCountry: text(details.destinationCountry),
    destinationViaName: text(details.destinationViaName),
    destinationViaCode: text(details.destinationViaCode),
    destinationViaCountry: text(details.destinationViaCountry),
  })
}

export function readCargoDetails(details: JsonObject): FreightCargoDetails {
  return freightCargoDetailsSchema.parse({
    cargoType: text(details.cargoType),
    containerType: text(details.containerType),
    pieces: intOrNull(details.pieces),
    weightKg: weight(details.weightKg),
    volumeCbm: amount(details.volumeCbm),
    chargeableWeightKg: weight(details.chargeableWeightKg),
    isHazmat: details.isHazmat === true,
    notes: text(details.notes),
  })
}

export function readLegDetails(details: JsonObject): FreightLegDetails {
  const fcl =
    details.fcl &&
    typeof details.fcl === "object" &&
    !Array.isArray(details.fcl)
      ? (details.fcl as JsonObject)
      : null
  const air =
    details.air &&
    typeof details.air === "object" &&
    !Array.isArray(details.air)
      ? (details.air as JsonObject)
      : null
  const cartage =
    details.cartage &&
    typeof details.cartage === "object" &&
    !Array.isArray(details.cartage)
      ? (details.cartage as JsonObject)
      : null

  return freightLegDetailsSchema.parse({
    serviceType: text(details.serviceType),
    inScope: details.inScope !== false,
    scopeReason: text(details.scopeReason),
    originName: text(details.originName),
    originCode: text(details.originCode),
    originCountry: text(details.originCountry),
    destinationName: text(details.destinationName),
    destinationCode: text(details.destinationCode),
    destinationCountry: text(details.destinationCountry),
    carrierNameSnapshot: text(details.carrierNameSnapshot),
    vendorNameSnapshot: text(details.vendorNameSnapshot),
    vendorCompanyId: text(details.vendorCompanyId),
    sourceRateId: text(details.sourceRateId),
    transitDaysMin: intOrNull(details.transitDaysMin),
    transitDaysMax: intOrNull(details.transitDaysMax),
    rateOptionLabel: text(details.rateOptionLabel),
    rateOptionKind: text(details.rateOptionKind),
    isRateAlternative: details.isRateAlternative === true,
    fcl: fcl
      ? {
          containerType: text(fcl.containerType),
          containerQty: intOrNull(fcl.containerQty),
          freeDays: intOrNull(fcl.freeDays),
          demurrageNotes: text(fcl.demurrageNotes),
        }
      : null,
    air: air
      ? {
          airlineCode: text(air.airlineCode),
          flightNumber: text(air.flightNumber),
          chargeableWeightKg: weight(air.chargeableWeightKg),
          volumeWeightKg: weight(air.volumeWeightKg),
          uldType: text(air.uldType),
        }
      : null,
    cartage: cartage
      ? {
          vehicleType: text(cartage.vehicleType),
          waitingHours: amount(cartage.waitingHours),
          distanceKm: amount(cartage.distanceKm),
          pickupWindow: text(cartage.pickupWindow),
        }
      : null,
  })
}
