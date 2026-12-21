import {
  chargeAppliesToEquipment,
  type FreightContractCharge,
  type FreightContractRate,
  type FreightEquipmentCost,
  type FreightRateContractDetails,
} from "@workspace/contract"

export function emptyEquipment(currency: string): FreightEquipmentCost {
  return {
    equipmentType: "40HC",
    currency: currency.trim() || "USD",
    buyAmount: "",
    calcMethod: "per_unit",
  }
}

export function emptyCharge(currency: string): FreightContractCharge {
  return {
    name: "",
    kind: "surcharge",
    currency: currency.trim() || "USD",
    buyAmount: "",
    calcMethod: "flat",
    equipmentType: null,
  }
}

export function replaceAt<T>(
  items: T[],
  index: number,
  patch: Partial<T>
): T[] {
  return items.map((item, itemIndex) =>
    itemIndex === index ? { ...item, ...patch } : item
  )
}

export function removeAt<T>(items: T[], index: number): T[] {
  return items.filter((_, itemIndex) => itemIndex !== index)
}

export function routeLabel(rate: {
  origin: string
  destination: string
  viaPorts?: string[] | null
}) {
  const stops = [
    rate.origin.trim() || "Origin",
    ...(rate.viaPorts ?? []).map((port) => port.trim()).filter(Boolean),
    rate.destination.trim() || "Destination",
  ]
  return stops.join(" → ")
}

export function transitLabel(rate: FreightContractRate) {
  const min = rate.transitDaysMin
  const max = rate.transitDaysMax
  if (min != null && max != null) {
    return min === max ? `${min} days` : `${min}–${max} days`
  }
  if (min != null) return `${min} days`
  if (max != null) return `${max} days`
  return "—"
}

export function chargeNames(rate: FreightContractRate, equipmentType: string) {
  return rate.charges
    .filter((charge) => chargeAppliesToEquipment(charge, equipmentType))
    .map((charge) => charge.name.trim())
    .filter(Boolean)
}

export function chargeLabel(rate: FreightContractRate, equipmentType: string) {
  const names = chargeNames(rate, equipmentType)
  if (names.length === 0) return "—"
  return names.join(", ")
}

export function chargeSummary(
  rate: FreightContractRate,
  equipmentType: string,
  visible = 2
) {
  const names = chargeNames(rate, equipmentType)
  if (names.length === 0) return { label: "—", extra: 0 }
  const shown = names.slice(0, visible)
  return {
    label: shown.join(", "),
    extra: Math.max(0, names.length - shown.length),
  }
}

export function parseTransitDays(value: string) {
  return value ? Number(value) : null
}

export function replaceRate(
  details: FreightRateContractDetails,
  rate: FreightContractRate
): FreightRateContractDetails {
  return {
    ...details,
    rates: details.rates.map((item) => (item.id === rate.id ? rate : item)),
  }
}

export function removeRate(
  details: FreightRateContractDetails,
  rateId: string
): FreightRateContractDetails {
  return {
    ...details,
    rates: details.rates.filter((item) => item.id !== rateId),
  }
}
