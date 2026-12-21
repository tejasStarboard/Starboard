import type { RateOffer } from "@workspace/quotes"

import type { CatalogItemRecord } from "@workspace/catalog-kernel"

import { readFreightRateContractDetails } from "./details-read"
import { chargeAppliesToEquipment } from "./charge-equipment"
import {
  freightCurrency,
  isFreightRateActive,
  type FreightContractRate,
  type FreightRateContractDetails,
} from "./details"

export type FlattenedRateRow = {
  id: string
  contractId: string
  contractName: string
  rateId: string
  carrierName: string | null
  vendorName: string | null
  mode: string
  origin: string
  destination: string
  equipmentType: string
  currency: string
  buyAmount: string
  validFrom: string | null
  validTo: string | null
  status: string
  transitDaysMin: number | null
  transitDaysMax: number | null
}

function matchesPlace(value: string, needle?: string | null): boolean {
  const query = needle?.trim().toLowerCase()
  if (!query) return true
  return value.trim().toLowerCase().includes(query)
}

function matchingCharges(rate: FreightContractRate, equipmentType: string) {
  return rate.charges.filter((charge) =>
    chargeAppliesToEquipment(charge, equipmentType)
  )
}

export function flattenContractRates(
  item: CatalogItemRecord,
  details: FreightRateContractDetails = readFreightRateContractDetails(
    item.details
  )
): FlattenedRateRow[] {
  if (item.isActive === false) return []
  return details.rates.flatMap((rate) => {
    if (!isFreightRateActive(rate)) return []
    return rate.equipment.map((equipment) => ({
      id: `${item.id}:${rate.id}:${equipment.equipmentType}`,
      contractId: item.id,
      contractName: item.name,
      rateId: rate.id,
      carrierName: details.carrierName || null,
      vendorName: details.vendorName,
      mode: details.mode,
      origin: rate.origin,
      destination: rate.destination,
      equipmentType: equipment.equipmentType,
      currency: freightCurrency(equipment.currency, details.currency),
      buyAmount: equipment.buyAmount,
      validFrom: item.validFrom,
      validTo: item.validTo,
      status: item.status,
      transitDaysMin: rate.transitDaysMin,
      transitDaysMax: rate.transitDaysMax,
    }))
  })
}

export function rateRowToOffer(
  item: CatalogItemRecord,
  rate: FreightContractRate,
  equipmentType: string,
  details: FreightRateContractDetails = readFreightRateContractDetails(
    item.details
  )
): RateOffer | null {
  if (item.isActive === false || !isFreightRateActive(rate)) return null
  const equipment = rate.equipment.find(
    (row) => row.equipmentType.toLowerCase() === equipmentType.toLowerCase()
  )
  if (!equipment) return null
  const charges = matchingCharges(rate, equipment.equipmentType)
  return {
    id: `${item.id}:${rate.id}:${equipment.equipmentType}`,
    source: "rate",
    carrierName: details.carrierName || null,
    vendorName: details.vendorName,
    origin: rate.origin || null,
    destination: rate.destination || null,
    currency: freightCurrency(equipment.currency, details.currency),
    buyAmount: equipment.buyAmount,
    transitDaysMin: rate.transitDaysMin,
    transitDaysMax: rate.transitDaysMax,
    chargeLines: [
      {
        name: `${details.mode.toUpperCase()} freight`,
        kind: "freight",
        currency: freightCurrency(equipment.currency, details.currency),
        buyAmount: equipment.buyAmount,
        unit: equipment.calcMethod === "flat" ? "Flat" : "Per Eq",
        isBaseFreight: true,
        sourceChargeId: `${item.id}:${rate.id}:${equipment.equipmentType}:freight`,
      },
      ...charges.map((charge, index) => ({
        name: charge.name,
        kind: charge.kind,
        currency: freightCurrency(charge.currency, details.currency),
        buyAmount: charge.buyAmount,
        sourceChargeId: `${item.id}:${rate.id}:${equipment.equipmentType}:charge:${index}`,
      })),
    ],
  }
}

export function contractToOffers(
  item: CatalogItemRecord,
  filters: {
    origin?: string | null
    destination?: string | null
    mode?: string | null
    carrier?: string | null
    equipment?: string | null
    q?: string | null
  } = {}
): RateOffer[] {
  if (item.isActive === false) return []
  const details = readFreightRateContractDetails(item.details)
  if (filters.mode && details.mode !== filters.mode) return []
  if (
    filters.carrier &&
    !matchesPlace(
      `${details.carrierName} ${details.vendorName ?? ""}`,
      filters.carrier
    )
  ) {
    return []
  }

  return details.rates.flatMap((rate) => {
    if (!isFreightRateActive(rate)) return []
    if (!matchesPlace(rate.origin, filters.origin)) return []
    if (!matchesPlace(rate.destination, filters.destination)) return []
    return rate.equipment.flatMap((equipment) => {
      if (
        filters.equipment &&
        equipment.equipmentType.toLowerCase() !==
          filters.equipment.trim().toLowerCase()
      ) {
        return []
      }
      const offer = rateRowToOffer(item, rate, equipment.equipmentType, details)
      if (!offer) return []
      if (filters.q) {
        const hay =
          `${item.name} ${details.carrierName} ${details.vendorName ?? ""} ${rate.origin} ${rate.destination} ${equipment.equipmentType} ${details.mode}`.toLowerCase()
        if (!hay.includes(filters.q.trim().toLowerCase())) return []
      }
      return [offer]
    })
  })
}
