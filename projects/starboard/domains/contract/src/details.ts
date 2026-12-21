import type { FreightLaneMode } from "@workspace/quotes"

export const RATE_CONTRACT_KIND = "rate_contract"

export type FreightEquipmentCost = {
  equipmentType: string
  currency: string
  buyAmount: string
  calcMethod: "flat" | "per_unit"
}

export type FreightContractCharge = {
  name: string
  kind: string
  currency: string
  buyAmount: string
  calcMethod: string
  equipmentType: string | null
}

export type FreightContractRate = {
  id: string
  origin: string
  destination: string
  viaPorts: string[]
  transitDaysMin: number | null
  transitDaysMax: number | null
  isActive: boolean
  equipment: FreightEquipmentCost[]
  charges: FreightContractCharge[]
}

export function isFreightRateActive(rate: { isActive?: boolean }) {
  return rate.isActive !== false
}

export function freightCurrency(
  value: string | null | undefined,
  fallback: string
) {
  return value?.trim() || fallback.trim() || "USD"
}

export function withFreightRowCurrencies(
  details: FreightRateContractDetails
): FreightRateContractDetails {
  const fallback = freightCurrency(details.currency, "USD")
  return {
    ...details,
    currency: fallback,
    rates: details.rates.map((rate) => ({
      ...rate,
      equipment: rate.equipment.map((row) => ({
        ...row,
        currency: freightCurrency(row.currency, fallback),
      })),
      charges: rate.charges.map((row) => ({
        ...row,
        currency: freightCurrency(row.currency, fallback),
      })),
    })),
  }
}

export type FreightRateContractDetails = {
  contractNumber: string | null
  carrierName: string
  vendorName: string | null
  mode: FreightLaneMode
  currency: string
  rates: FreightContractRate[]
}

export function emptyFreightRateContractDetails(): FreightRateContractDetails {
  return {
    contractNumber: null,
    carrierName: "",
    vendorName: null,
    mode: "fcl",
    currency: "USD",
    rates: [],
  }
}

export function emptyFreightContractRate(): FreightContractRate {
  return {
    id: crypto.randomUUID(),
    origin: "",
    destination: "",
    viaPorts: [],
    transitDaysMin: null,
    transitDaysMax: null,
    isActive: true,
    equipment: [
      {
        equipmentType: "40HC",
        currency: "USD",
        buyAmount: "",
        calcMethod: "per_unit",
      },
    ],
    charges: [],
  }
}
