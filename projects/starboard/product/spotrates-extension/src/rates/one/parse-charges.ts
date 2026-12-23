import type { FclChargeGroup, FclChargeLine } from "@/rates/fcl/types"
import { starboardContainerType } from "@/rates/one/containers"
import { asArray, asNumber, asRecord, asString } from "@/rates/read"

export function readOneCharges(
  freight: Record<string, unknown>
): FclChargeLine[] {
  return [
    ...readChargeGroup(freight.basicOceanFreightCharges, "freight"),
    ...readChargeGroup(freight.freightCharges, "freight"),
    ...readChargeGroup(freight.promotionCharges, "freight"),
    ...readChargeGroup(freight.originCharges, "origin"),
    ...readChargeGroup(freight.destinationCharges, "destination"),
  ]
}

export function oneOfferTotal(sailing: Record<string, unknown>): number | null {
  const total = asNumber(sailing.totalPrice)
  if (total === null) {
    return null
  }
  return total + (asNumber(sailing.totalPricePromotion) ?? 0)
}

function readChargeGroup(
  value: unknown,
  group: FclChargeGroup
): FclChargeLine[] {
  return asArray(value).flatMap((item) => {
    const line = readCharge(item, group)
    return line ? [line] : []
  })
}

function readCharge(
  value: unknown,
  group: FclChargeGroup
): FclChargeLine | null {
  const record = asRecord(value)
  const description = asString(record?.chargeName)
  const currency = asString(record?.chargeCurrency)
  const total = asNumber(record?.totalAmount) ?? asNumber(record?.chargeAmount)
  if (!record || !description || !currency || total === null) {
    return null
  }

  const quantity = asNumber(record.quantity) ?? 1
  const unitPrice = asNumber(record.chargeAmount) ?? total
  return {
    group,
    description,
    basis: asString(record.equipmentIsoCode) ? "PER_CONTAINER" : "PER_DOC",
    quantity,
    unitPrice,
    total,
    currency,
    containerType: starboardContainerType(asString(record.equipmentIsoCode)),
  }
}
