import type {
  FclChargeGroup,
  FclChargeLine,
  FclSpotFee,
} from "@/rates/fcl/types"
import {
  maerskContainerLabel,
  starboardContainerType,
} from "@/rates/maersk/containers"
import { asArray, asNumber, asRecord, asString } from "@/rates/maersk/read"

export function readMaerskCharges(price: Record<string, unknown> | null): {
  currency: string
  total: number | null
  lines: FclChargeLine[]
} {
  const lines: FclChargeLine[] = []

  for (const item of asArray(price?.pricesPerContainer)) {
    const record = asRecord(item)
    if (!record) {
      continue
    }
    const containerType = starboardContainerType(
      asString(record.containerSizeType)
    )
    const bas = readChargeLine(record.bas, "freight", containerType)
    if (bas) {
      lines.push(bas)
    }
    for (const surcharge of asArray(record.surchargesPerContainer)) {
      const line = readChargeLine(
        surcharge,
        chargeGroup(asRecord(surcharge)?.rateTypeCode),
        containerType
      )
      if (line) {
        lines.push(line)
      }
    }
  }

  for (const doc of asArray(price?.surchargesPerDoc)) {
    const line = readChargeLine(
      doc,
      chargeGroup(asRecord(doc)?.rateTypeCode),
      null
    )
    if (line) {
      lines.push(line)
    }
  }

  return {
    currency: asString(price?.totalPriceCurrency) ?? "USD",
    total: asNumber(price?.total),
    lines,
  }
}

export function readMaerskSpotFees(value: unknown): FclSpotFee[] {
  return asArray(value).flatMap((item) => {
    const record = asRecord(item)
    if (!record) {
      return []
    }
    const containerType = starboardContainerType(
      asString(record.containerSizeType)
    )
    const currency = asString(record.currency) ?? "USD"
    return asArray(record.charges).flatMap((charge) => {
      const fee = asRecord(charge)
      const amount = asNumber(fee?.chargeFee)
      if (!fee || amount === null) {
        return []
      }
      return [
        {
          containerType,
          name: asString(fee.displayName) ?? asString(fee.penaltyType) ?? "Fee",
          amount,
          currency,
        },
      ]
    })
  })
}

export function offerContainersFromPrice(
  price: Record<string, unknown> | null,
  fallback: Array<{ type: string; label: string; qty: number }>
): Array<{ type: string; label: string; qty: number }> {
  const fromPrice = asArray(price?.pricesPerContainer).flatMap((item) => {
    const record = asRecord(item)
    const sizeType = asString(record?.containerSizeType)
    const qty = asNumber(asRecord(record?.bas)?.qty)
    if (!sizeType || qty === null) {
      return []
    }
    return [
      {
        type: starboardContainerType(sizeType),
        label: maerskContainerLabel(sizeType),
        qty,
      },
    ]
  })

  return fromPrice.length > 0 ? fromPrice : fallback
}

function readChargeLine(
  value: unknown,
  group: FclChargeGroup,
  containerType: string | null
): FclChargeLine | null {
  const record = asRecord(value)
  if (!record) {
    return null
  }

  const quantity = asNumber(record.qty) ?? 1
  const unitPrice = asNumber(record.rate) ?? 0
  const total = asNumber(record.amount) ?? unitPrice * quantity
  const currency = asString(record.currency) ?? "USD"
  const description =
    asString(record.chargeDescription) ??
    asString(record.chargeCode) ??
    "Charge"

  return {
    group,
    description,
    basis: asString(record.rateBasis) ?? "PER_CONTAINER",
    quantity,
    unitPrice,
    total,
    currency,
    containerType,
  }
}

function chargeGroup(value: unknown): FclChargeGroup {
  const code = asString(value)?.toLowerCase()
  if (code === "freight" || code === "origin" || code === "destination") {
    return code
  }
  return "other"
}
