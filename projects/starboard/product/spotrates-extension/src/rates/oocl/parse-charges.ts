import type { ContainerLoad } from "@/quote/containers"
import type { FclChargeGroup, FclChargeLine } from "@/rates/fcl/types"
import { ooclSizeType, starboardContainerType } from "@/rates/oocl/containers"
import { asArray, asNumber, asRecord, asString } from "@/rates/read"

export function readOoclOceanCharges(
  feeMap: Record<string, unknown> | null,
  containers: ContainerLoad[]
): FclChargeLine[] {
  return containers.flatMap((container) => {
    const sizeType = ooclSizeType(container.containerType)
    const unitPrice = asNumber(feeMap?.[sizeType])
    if (unitPrice === null) {
      return []
    }
    return [
      {
        group: "freight" as const,
        description: "Ocean freight",
        basis: "PER_CONTAINER",
        quantity: container.qty,
        unitPrice,
        total: unitPrice * container.qty,
        currency: "USD",
        containerType: container.containerType,
      },
    ]
  })
}

export function oceanTotal(lines: FclChargeLine[]): number | null {
  if (lines.length === 0) {
    return null
  }
  return lines.reduce((sum, line) => sum + line.total, 0)
}

export function readOoclSurcharges(
  payload: unknown,
  containers: ContainerLoad[]
): FclChargeLine[] {
  const rates = asArray(asRecord(payload)?.rates)
  const first = asRecord(rates[0])
  return asArray(first?.oceanSurcharges).flatMap((item) =>
    readSurcharge(item, containers)
  )
}

function readSurcharge(
  value: unknown,
  containers: ContainerLoad[]
): FclChargeLine[] {
  const record = asRecord(value)
  if (!record) {
    return []
  }

  const description =
    asString(record.chargeName) ?? asString(record.chargeCode) ?? "Charge"
  const group = surchargeGroup(record)
  const items = asArray(record.chargeItems)
  const requested = new Set(
    containers.map((container) => ooclSizeType(container.containerType))
  )

  const blItem = items
    .map((item) => asRecord(item))
    .find(
      (charge) =>
        charge &&
        asString(charge.chargeLevel) === "BL" &&
        requested.has(asString(charge.sizeType) ?? "")
    )
  if (blItem) {
    const unitPrice = asNumber(blItem.amount)
    if (unitPrice === null) {
      return []
    }
    return [
      {
        group,
        description,
        basis: "PER_DOC",
        quantity: 1,
        unitPrice,
        total: unitPrice,
        currency: asString(blItem.currencyCode) ?? "USD",
        containerType: null,
      },
    ]
  }

  return containers.flatMap((container) => {
    const sizeType = ooclSizeType(container.containerType)
    return items.flatMap((item) => {
      const charge = asRecord(item)
      if (
        !charge ||
        asString(charge.sizeType) !== sizeType ||
        !weightApplies(charge.weightRange, container.weightKg)
      ) {
        return []
      }
      const unitPrice = asNumber(charge.amount)
      if (unitPrice === null) {
        return []
      }
      return [
        {
          group,
          description,
          basis: "PER_CONTAINER",
          quantity: container.qty,
          unitPrice,
          total: unitPrice * container.qty,
          currency: asString(charge.currencyCode) ?? "USD",
          containerType: starboardContainerType(sizeType),
        },
      ]
    })
  })
}

function surchargeGroup(record: Record<string, unknown>): FclChargeGroup {
  if (record.ibCharge === true) {
    return "destination"
  }
  const payment = asString(record.paymentTerm)?.toLowerCase()
  if (payment === "collect") {
    return "destination"
  }
  if (payment === "prepaid") {
    return "origin"
  }
  return "other"
}

function weightApplies(value: unknown, weightKg: number): boolean {
  const range = asRecord(value)
  if (!range) {
    return true
  }
  const from = asNumber(range.fromValue)
  const to = asNumber(range.toValue)
  if (from !== null) {
    const ok =
      range.fromInclusive === false ? weightKg > from : weightKg >= from
    if (!ok) {
      return false
    }
  }
  if (to !== null) {
    const ok = range.toInclusive === true ? weightKg <= to : weightKg < to
    if (!ok) {
      return false
    }
  }
  return true
}
