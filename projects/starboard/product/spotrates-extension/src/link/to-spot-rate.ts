import type { SpotCharge, SpotRate } from "@workspace/quotes/spot-link"

import type { FclChargeLine, FclRateOffer } from "@/rates/fcl/types"

/** The parts of a carrier offer that a quote needs. */
export function toSpotRate(offer: FclRateOffer): SpotRate {
  const { total, currency, lines } = offer.charges
  const minutes = offer.dates.transitMinutes
  const charges = lines.map(toCharge)

  if (charges.length === 0 && total !== null) {
    charges.push({
      group: "freight",
      name: "Ocean freight",
      currency,
      unitPrice: total,
      quantity: 1,
      unit: "Flat",
      containerType: null,
    })
  }

  return {
    id: `${offer.carrierId}:${offer.offerId}`,
    carrierName: offer.carrierName,
    productName: offer.productName,
    vesselName: offer.vessel.name,
    voyageNumber: offer.vessel.voyageNumber,
    departure: offer.dates.departure,
    arrival: offer.dates.arrival,
    transitDays:
      minutes === null || minutes < 0 ? null : Math.round(minutes / (24 * 60)),
    viaPorts: offer.route.viaPorts.map((port) => port.name),
    viaPortCodes: offer.route.viaPorts.map((port) => port.code),
    charges,
  }
}

function toCharge(line: FclChargeLine): SpotCharge {
  const shared = {
    group: line.group,
    name: line.description,
    currency: line.currency,
    containerType: line.containerType,
  }
  // Some charges are not price times count, so the total is kept as one amount.
  if (Math.abs(line.unitPrice * line.quantity - line.total) > 0.01) {
    return { ...shared, unitPrice: line.total, quantity: 1, unit: "Flat" }
  }
  return {
    ...shared,
    unitPrice: line.unitPrice,
    quantity: line.quantity,
    unit: unitOf(line),
  }
}

function unitOf(line: FclChargeLine): SpotCharge["unit"] {
  const basis = line.basis.toUpperCase()
  if (line.containerType || basis.includes("CONTAINER")) return "Per Eq"
  if (basis.includes("DOC") || basis.includes("BL")) return "Per B/L"
  return "Flat"
}
