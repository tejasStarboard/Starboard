import { isFreightLaneMode } from "@workspace/quotes"

import {
  emptyFreightRateContractDetails,
  withFreightRowCurrencies,
  type FreightContractCharge,
  type FreightContractRate,
  type FreightEquipmentCost,
  type FreightRateContractDetails,
} from "./details"
import { freightRateContractDetailsSchema } from "./details-schema"

function asText(value: unknown): string {
  return typeof value === "string" ? value.trim() : ""
}

function asNullableText(value: unknown): string | null {
  const text = asText(value)
  return text ? text : null
}

function asTextList(value: unknown): string[] {
  if (!Array.isArray(value)) return []
  return value.map(asText).filter(Boolean)
}

function asInt(value: unknown): number | null {
  if (typeof value === "number" && Number.isInteger(value)) return value
  if (typeof value === "string" && value.trim()) {
    const parsed = Number(value)
    return Number.isInteger(parsed) ? parsed : null
  }
  return null
}

function readEquipment(value: unknown): FreightEquipmentCost[] {
  if (!Array.isArray(value)) return []
  return value.flatMap((row) => {
    if (typeof row !== "object" || row === null) return []
    const item = row as Record<string, unknown>
    const equipmentType = asText(item.equipmentType)
    if (!equipmentType) return []
    return [
      {
        equipmentType,
        currency: asText(item.currency),
        buyAmount: asText(item.buyAmount),
        calcMethod: item.calcMethod === "flat" ? "flat" : "per_unit",
      },
    ]
  })
}

function readCharges(value: unknown): FreightContractCharge[] {
  if (!Array.isArray(value)) return []
  return value.flatMap((row) => {
    if (typeof row !== "object" || row === null) return []
    const item = row as Record<string, unknown>
    const name = asText(item.name)
    if (!name) return []
    return [
      {
        name,
        kind: asText(item.kind) || "surcharge",
        currency: asText(item.currency),
        buyAmount: asText(item.buyAmount),
        calcMethod: asText(item.calcMethod) || "flat",
        equipmentType: asNullableText(item.equipmentType),
      },
    ]
  })
}

function readRate(value: unknown): FreightContractRate | null {
  if (typeof value !== "object" || value === null) return null
  const item = value as Record<string, unknown>
  const id = asText(item.id)
  if (!id) return null
  return {
    id,
    origin: asText(item.origin),
    destination: asText(item.destination),
    viaPorts: asTextList(item.viaPorts),
    transitDaysMin: asInt(item.transitDaysMin),
    transitDaysMax: asInt(item.transitDaysMax),
    isActive: item.isActive !== false,
    equipment: readEquipment(item.equipment),
    charges: readCharges(item.charges),
  }
}

export function readFreightRateContractDetails(
  value: unknown
): FreightRateContractDetails {
  const parsed = freightRateContractDetailsSchema.safeParse(value)
  if (parsed.success) return withFreightRowCurrencies(parsed.data)

  const fallback = emptyFreightRateContractDetails()
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return fallback
  }
  const item = value as Record<string, unknown>
  const mode = asText(item.mode)
  return withFreightRowCurrencies({
    contractNumber: asNullableText(item.contractNumber),
    carrierName: asText(item.carrierName),
    vendorName: asNullableText(item.vendorName),
    mode: isFreightLaneMode(mode) ? mode : fallback.mode,
    currency: asText(item.currency) || fallback.currency,
    rates: Array.isArray(item.rates)
      ? item.rates.flatMap((rate) => {
          const next = readRate(rate)
          return next ? [next] : []
        })
      : [],
  })
}
