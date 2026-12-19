import type { Incoterm } from "./incoterms"
import type { FreightLaneMode, ServiceType } from "./modes"

export type FreightQuoteDetails = {
  incoterm: Incoterm | null
  commodity: string | null
}

export type FreightLaneDetails = {
  originCountry: string | null
  originViaName: string | null
  originViaCode: string | null
  originViaCountry: string | null
  destinationCountry: string | null
  destinationViaName: string | null
  destinationViaCode: string | null
  destinationViaCountry: string | null
}

export type FreightFclDetails = {
  containerType: string | null
  containerQty: number | null
  freeDays: number | null
  demurrageNotes: string | null
}

export type FreightAirDetails = {
  airlineCode: string | null
  flightNumber: string | null
  chargeableWeightKg: string | null
  volumeWeightKg: string | null
  uldType: string | null
}

export type FreightCartageDetails = {
  vehicleType: string | null
  waitingHours: string | null
  distanceKm: string | null
  pickupWindow: string | null
}

export type FreightLegDetails = {
  serviceType: ServiceType | null
  inScope: boolean
  scopeReason: string | null
  originName: string | null
  originCode: string | null
  originCountry: string | null
  destinationName: string | null
  destinationCode: string | null
  destinationCountry: string | null
  carrierNameSnapshot: string | null
  vendorNameSnapshot: string | null
  vendorCompanyId: string | null
  sourceRateId: string | null
  transitDaysMin: number | null
  transitDaysMax: number | null
  rateOptionLabel: string | null
  rateOptionKind: string | null
  isRateAlternative: boolean
  fcl: FreightFclDetails | null
  air: FreightAirDetails | null
  cartage: FreightCartageDetails | null
}

export type FreightCargoDetails = {
  cargoType: string | null
  containerType: string | null
  pieces: number | null
  weightKg: string | null
  volumeCbm: string | null
  chargeableWeightKg: string | null
  isHazmat: boolean
  notes: string | null
}

export type FreightLaneModeDetails = {
  mode: FreightLaneMode
  lane: FreightLaneDetails
  cargos: FreightCargoDetails[]
  legs: FreightLegDetails[]
}
