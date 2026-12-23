import type { CarrierId } from "@/carriers/catalog"
import type { ContainerLoad } from "@/quote/containers"

export type FclChargeGroup = "freight" | "origin" | "destination" | "other"

export type FclPlace = {
  code: string | null
  name: string
  terminal: string | null
  countryCode: string | null
  date: string | null
  time: string | null
}

export type FclDeadline = {
  name: string
  at: string
  key: string | null
}

export type FclRouteLeg = {
  from: FclPlace
  to: FclPlace
  vesselName: string | null
  voyageNumber: string | null
  serviceCode: string | null
  transportMode: string | null
  deadlines: FclDeadline[]
}

export type FclChargeLine = {
  group: FclChargeGroup
  description: string
  basis: string
  quantity: number
  unitPrice: number
  total: number
  currency: string
  containerType: string | null
}

export type FclSpotFee = {
  containerType: string
  name: string
  amount: number
  currency: string
}

export type FclFreeTime = {
  bound: "origin" | "destination"
  placeName: string
  kind: string
  days: number
  extraDays: number | null
  startEvent: string | null
  containerType: string | null
}

export type FclRateOffer = {
  carrierId: CarrierId
  carrierName: string
  offerId: string
  productName: string
  status: "priced" | "unavailable"
  unavailableReason: string | null
  route: {
    origin: FclPlace
    destination: FclPlace
    viaPorts: FclPlace[]
    legs: FclRouteLeg[]
  }
  dates: {
    departure: string | null
    arrival: string | null
    transitMinutes: number | null
    deadlines: FclDeadline[]
  }
  vessel: {
    name: string | null
    voyageNumber: string | null
    serviceCode: string | null
    imoNumber: string | null
    flagCode: string | null
  }
  containers: Array<{
    type: string
    label: string
    qty: number
  }>
  charges: {
    currency: string
    total: number | null
    lines: FclChargeLine[]
  }
  spotFees: FclSpotFee[]
  freeDays: FclFreeTime[]
}

/** One of our seaports close to the one asked for. */
export type FclNearbyPort = {
  code: string
  name: string
  lat: number
  lng: number
  distanceKm: number
}

export type FclResolvedPlace = {
  code: string
  name: string
  countryCode: string
  lat?: number | null
  lng?: number | null
  nearby?: FclNearbyPort[]
}

/** A carrier searched from a different port than the one asked for. */
export type FclPortSubstitution = {
  carrierName: string
  role: "origin" | "destination"
  requested: string
  used: string
  distanceKm: number | null
}

export type FclRateQuery = {
  origin: FclResolvedPlace
  destination: FclResolvedPlace
  containers: ContainerLoad[]
  commodityId: string
  weekOffset: number
  etd: string
}

export type FclRateSearchResult = {
  offers: FclRateOffer[]
  loadMore: boolean
  nextWeekOffset: number | null
  substitutions?: FclPortSubstitution[]
}

export type FclRateAdapter = {
  carrierId: CarrierId
  searchFromPage: (query: FclRateQuery) => Promise<FclRateSearchResult>
}

export function isFclRateSearchResult(
  value: unknown
): value is FclRateSearchResult {
  if (!value || typeof value !== "object") {
    return false
  }

  const result = value as {
    offers?: unknown
    loadMore?: unknown
    nextWeekOffset?: unknown
  }

  return (
    Array.isArray(result.offers) &&
    typeof result.loadMore === "boolean" &&
    (result.nextWeekOffset === null ||
      typeof result.nextWeekOffset === "number")
  )
}
