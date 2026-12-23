import {
  convertToBase,
  roundMoney,
  type FxRateTable,
} from "@workspace/fx/convert"
import type { SpotCharge, SpotRate } from "@workspace/quotes/spot-link"

import type { RateOffer } from "@/lib/quotes-api.types"

/** The kinds that put a charge under its group in the quote's table. */
const KIND: Record<SpotCharge["group"], string> = {
  freight: "freight",
  origin: "surcharge",
  destination: "accessorial",
  other: "other",
}

/** Every charge in the quote's currency, or `null` while a rate is missing. */
function quotedTotal(
  charges: readonly SpotCharge[],
  fx: FxRateTable
): number | null {
  let total = 0
  for (const charge of charges) {
    const code = charge.currency.trim().toUpperCase()
    if (code !== fx.base && !fx.rates[code]) return null
    const amount = charge.unitPrice * charge.quantity
    total += roundMoney(convertToBase(amount, code, fx), fx.base)
  }
  return roundMoney(total, fx.base)
}

/** A carrier's rate in the shape the rates sheet lists and adds to a quote. */
export function spotRateOffer(
  rate: SpotRate,
  route: { origin: string | null; destination: string | null },
  fx: FxRateTable
): RateOffer {
  const total = quotedTotal(rate.charges, fx)
  // The first line becomes the quote's base freight.
  const charges = [...rate.charges].sort(
    (a, b) => Number(b.group === "freight") - Number(a.group === "freight")
  )

  return {
    id: rate.id,
    source: "network",
    carrierName: rate.carrierName,
    vendorName: null,
    origin: route.origin,
    destination: route.destination,
    currency: fx.base,
    buyAmount: total ?? 0,
    transitDaysMin: rate.transitDays,
    transitDaysMax: rate.transitDays,
    live: { ...rate, total },
    chargeLines: charges.map((charge) => ({
      name: charge.name,
      kind: KIND[charge.group],
      currency: charge.currency.trim().toUpperCase(),
      buyAmount: charge.unitPrice,
      sellAmount: charge.unitPrice,
      quantity: charge.quantity,
      unit: charge.unit,
      isBaseFreight: charge.group === "freight",
      containerType: charge.containerType,
    })),
  }
}
