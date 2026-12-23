import type { JsonObject } from "@workspace/module-kit"
import {
  freightCargoDetailsSchema,
  freightLaneDetailsSchema,
  freightLegDetailsSchema,
  freightQuoteDetailsSchema,
} from "@workspace/quotes"

import type {
  CargoWrite,
  ChargeLineWrite,
  LaneWrite,
  LegWrite,
  QuoteDetail,
} from "./quote.types"

function asDetails(value: object): JsonObject {
  return JSON.parse(JSON.stringify(value)) as JsonObject
}

function text(value: string | null | undefined): string | null {
  if (value == null) return null
  const trimmed = value.trim()
  return trimmed.length === 0 ? null : trimmed
}

export function quoteDetailsFromHeader(input: {
  incoterm?: string | null
  commodity?: string | null
}): JsonObject {
  return asDetails(
    freightQuoteDetailsSchema.parse({
      incoterm: text(input.incoterm),
      commodity: text(input.commodity),
    })
  )
}

export function chargeLineDetailsFromWrite(
  line: Pick<
    ChargeLineWrite,
    | "quantity"
    | "unit"
    | "calcMethod"
    | "isBaseFreight"
    | "containerType"
    | "fromRate"
  > & { legId?: string | null }
): JsonObject {
  return asDetails({
    legId: text(line.legId),
    quantity: line.quantity ?? null,
    unit: text(line.unit),
    calcMethod: text(line.calcMethod) ?? "flat",
    isBaseFreight: line.isBaseFreight ?? false,
    containerType: text(line.containerType),
    fromRate: line.fromRate === true,
  })
}

type LaneSource = LaneWrite | QuoteDetail["lanes"][number]

export function quoteDocumentFromWrite(input: {
  incoterm?: string | null
  commodity?: string | null
  lanes: LaneSource[]
}): { details: JsonObject; legIdsByLane: string[][] } {
  const header = freightQuoteDetailsSchema.parse({
    incoterm: text(input.incoterm),
    commodity: text(input.commodity),
  })
  const legIdsByLane: string[][] = []
  const lanes = input.lanes.map((lane, laneIndex) => {
    const laneId =
      "id" in lane && typeof lane.id === "string" && lane.id
        ? lane.id
        : crypto.randomUUID()
    const cargos = (lane.cargos ?? []).map((cargo) => ({
      id:
        "id" in cargo && typeof cargo.id === "string" && cargo.id
          ? cargo.id
          : crypto.randomUUID(),
      laneId,
      ...JSON.parse(JSON.stringify(cargoDetailsFromWrite(cargo))),
    }))
    const legs = (lane.legs ?? []).map((leg, legIndex) => {
      const legId =
        "id" in leg && typeof leg.id === "string" && leg.id
          ? leg.id
          : crypto.randomUUID()
      return {
        id: legId,
        laneId,
        sortOrder: leg.sortOrder ?? legIndex,
        serviceType: text(leg.serviceType),
        ...JSON.parse(JSON.stringify(legDetailsFromWrite(leg))),
      }
    })
    legIdsByLane[laneIndex] = legs.map((leg) => leg.id)
    return {
      id: laneId,
      sortOrder: lane.sortOrder ?? laneIndex,
      primaryServiceType: text(lane.primaryServiceType),
      originName: text(lane.originName),
      originCode: text(lane.originCode),
      destinationName: text(lane.destinationName),
      destinationCode: text(lane.destinationCode),
      totalSellAmount:
        "totalSellAmount" in lane ? (lane.totalSellAmount ?? null) : null,
      totalBuyAmount:
        "totalBuyAmount" in lane ? (lane.totalBuyAmount ?? null) : null,
      ...JSON.parse(JSON.stringify(laneDetailsFromWrite(lane))),
      cargos,
      legs,
    }
  })
  return {
    details: asDetails({ ...header, lanes }),
    legIdsByLane,
  }
}

export function emptyQuoteDocument(): JsonObject {
  return quoteDocumentFromWrite({
    lanes: [
      {
        sortOrder: 0,
        cargos: [],
        legs: [{ sortOrder: 0, chargeLines: [] }],
      },
    ],
  }).details
}

export function laneDetailsFromWrite(
  lane: Pick<
    LaneWrite,
    | "originCountry"
    | "originViaName"
    | "originViaCode"
    | "originViaCountry"
    | "destinationCountry"
    | "destinationViaName"
    | "destinationViaCode"
    | "destinationViaCountry"
  >
): JsonObject {
  return asDetails(
    freightLaneDetailsSchema.parse({
      originCountry: text(lane.originCountry),
      originViaName: text(lane.originViaName),
      originViaCode: text(lane.originViaCode),
      originViaCountry: text(lane.originViaCountry),
      destinationCountry: text(lane.destinationCountry),
      destinationViaName: text(lane.destinationViaName),
      destinationViaCode: text(lane.destinationViaCode),
      destinationViaCountry: text(lane.destinationViaCountry),
    })
  )
}

export function cargoDetailsFromWrite(
  cargo: Pick<
    CargoWrite,
    | "cargoType"
    | "containerType"
    | "pieces"
    | "weightKg"
    | "volumeCbm"
    | "chargeableWeightKg"
    | "isHazmat"
    | "notes"
  >
): JsonObject {
  return asDetails(
    freightCargoDetailsSchema.parse({
      cargoType: text(cargo.cargoType),
      containerType: text(cargo.containerType),
      pieces: cargo.pieces ?? null,
      weightKg: cargo.weightKg ?? null,
      volumeCbm: cargo.volumeCbm ?? null,
      chargeableWeightKg: cargo.chargeableWeightKg ?? null,
      isHazmat: cargo.isHazmat ?? false,
      notes: text(cargo.notes),
    })
  )
}

export function legDetailsFromWrite(
  leg: Omit<LegWrite, "sortOrder" | "chargeLines">
): JsonObject {
  return asDetails(
    freightLegDetailsSchema.parse({
      serviceType: text(leg.serviceType),
      inScope: leg.inScope ?? true,
      scopeReason: text(leg.scopeReason),
      originName: text(leg.originName),
      originCode: text(leg.originCode),
      originCountry: text(leg.originCountry),
      destinationName: text(leg.destinationName),
      destinationCode: text(leg.destinationCode),
      destinationCountry: text(leg.destinationCountry),
      carrierNameSnapshot: text(leg.carrierNameSnapshot),
      vendorNameSnapshot: text(leg.vendorNameSnapshot),
      vendorCompanyId: text(leg.vendorCompanyId),
      sourceRateId: text(leg.sourceRateId),
      transitDaysMin: leg.transitDaysMin ?? null,
      transitDaysMax: leg.transitDaysMax ?? null,
      rateOptionLabel: text(leg.rateOptionLabel),
      rateOptionKind: text(leg.rateOptionKind),
      isRateAlternative: leg.isRateAlternative ?? false,
      fcl: leg.fcl
        ? {
            containerType: text(leg.fcl.containerType),
            containerQty: leg.fcl.containerQty ?? null,
            freeDays: leg.fcl.freeDays ?? null,
            demurrageNotes: text(leg.fcl.demurrageNotes),
          }
        : null,
      air: leg.air
        ? {
            airlineCode: text(leg.air.airlineCode),
            flightNumber: text(leg.air.flightNumber),
            chargeableWeightKg: leg.air.chargeableWeightKg ?? null,
            volumeWeightKg: leg.air.volumeWeightKg ?? null,
            uldType: text(leg.air.uldType),
          }
        : null,
      cartage: leg.cartage
        ? {
            vehicleType: text(leg.cartage.vehicleType),
            waitingHours: leg.cartage.waitingHours ?? null,
            distanceKm: leg.cartage.distanceKm ?? null,
            pickupWindow: text(leg.cartage.pickupWindow),
          }
        : null,
    })
  )
}

export const emptyLaneDetails = laneDetailsFromWrite({})

export const emptyLegDetails = legDetailsFromWrite({})
