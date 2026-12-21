import type {
  BookingCargoConfig,
  BookingCargoItem,
  BookingContainerConfig,
  BookingQuoteContext,
} from "@workspace/bookings"

function text(value: unknown): string | null {
  return typeof value === "string" && value.trim() ? value.trim() : null
}

function asObject(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null
  return value as Record<string, unknown>
}

function asObjects(value: unknown): Record<string, unknown>[] {
  if (!Array.isArray(value)) return []
  return value.flatMap((item) => {
    const row = asObject(item)
    return row ? [row] : []
  })
}

function amount(value: unknown): string | null {
  if (typeof value === "number" && Number.isFinite(value)) return String(value)
  return text(value)
}

function weight(value: unknown): string | null {
  const raw = amount(value)
  if (!raw) return null
  const n = Number(raw)
  return Number.isFinite(n) ? n.toFixed(3) : raw
}

function intOrNull(value: unknown): number | null {
  if (typeof value === "number" && Number.isInteger(value)) return value
  if (typeof value === "string" && value.trim()) {
    const parsed = Number(value)
    return Number.isInteger(parsed) ? parsed : null
  }
  return null
}

function isoDate(value: Date | string | null | undefined): string | null {
  if (!value) return null
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value.toISOString()
  }
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? null : date.toISOString()
}

function laneMode(lane: Record<string, unknown>): string | null {
  return text(lane.primaryServiceType) ?? text(lane.mode)
}

function cargoItem(row: Record<string, unknown>): BookingCargoItem {
  return {
    cargoType: text(row.cargoType),
    pieces: intOrNull(row.pieces),
    weightKg: weight(row.weightKg),
    volumeCbm: amount(row.volumeCbm),
    chargeableWeightKg: weight(row.chargeableWeightKg),
    isHazmat: row.isHazmat === true,
    notes: text(row.notes),
  }
}

function containersFromLane(
  lane: Record<string, unknown>
): BookingContainerConfig[] {
  const fromCargo = asObjects(lane.cargos).flatMap((cargo) => {
    const containerType = text(cargo.containerType)
    if (!containerType) return []
    return [
      {
        containerType,
        qty: intOrNull(cargo.pieces) ?? 1,
        weightKg: weight(cargo.weightKg),
      },
    ]
  })
  if (fromCargo.length > 0) return fromCargo

  const legs = asObjects(lane.legs)
  const fclLeg = legs.find((leg) => asObject(leg.fcl)) ?? legs[0]
  const fcl = fclLeg ? asObject(fclLeg.fcl) : null
  const containerType = fcl ? text(fcl.containerType) : null
  if (!containerType) return []
  return [
    {
      containerType,
      qty: intOrNull(fcl?.containerQty) ?? 1,
      weightKg: null,
    },
  ]
}

function cargoConfigFromLane(
  lane: Record<string, unknown> | null
): BookingCargoConfig {
  if (!lane) {
    return { containers: [], cargos: [], freeDays: null, vehicleType: null }
  }
  const cargos = asObjects(lane.cargos)
    .filter((cargo) => !text(cargo.containerType))
    .map(cargoItem)
  const legs = asObjects(lane.legs)
  const primary = legs.find((leg) => leg.inScope !== false) ?? legs[0]
  const fcl = primary ? asObject(primary.fcl) : null
  const cartage = primary ? asObject(primary.cartage) : null
  return {
    containers: containersFromLane(lane),
    cargos,
    freeDays: fcl ? intOrNull(fcl.freeDays) : null,
    vehicleType: cartage ? text(cartage.vehicleType) : null,
  }
}

export function quoteContextFromQuote(input: {
  details: unknown
  validFrom?: Date | string | null
  validTo?: Date | string | null
  displayCurrency?: string | null
  mode: string
}): BookingQuoteContext {
  const details = asObject(input.details) ?? {}
  const lanes = asObjects(details.lanes)
  const matched =
    lanes.find((lane) => laneMode(lane) === input.mode) ?? lanes[0] ?? null

  return {
    originName: matched ? text(matched.originName) : null,
    originCode: matched ? text(matched.originCode) : null,
    originCountry: matched ? text(matched.originCountry) : null,
    originViaName: matched ? text(matched.originViaName) : null,
    originViaCode: matched ? text(matched.originViaCode) : null,
    destinationName: matched ? text(matched.destinationName) : null,
    destinationCode: matched ? text(matched.destinationCode) : null,
    destinationCountry: matched ? text(matched.destinationCountry) : null,
    destinationViaName: matched ? text(matched.destinationViaName) : null,
    destinationViaCode: matched ? text(matched.destinationViaCode) : null,
    incoterm: text(details.incoterm),
    commodity: text(details.commodity),
    validFrom: isoDate(input.validFrom),
    validTo: isoDate(input.validTo),
    displayCurrency: text(input.displayCurrency),
    cargoConfig: cargoConfigFromLane(matched),
  }
}
