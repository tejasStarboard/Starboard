import type { BookingRecord } from "@workspace/bookings-kernel"
import type { FreightLaneMode } from "@workspace/quotes"

import type { BookingFormSnapshot } from "./forms/abstract-booking-carrier-form"

/** Freight desk view of a kernel booking. Other packs keep their own payload in `details`. */
export type BookingRow = BookingRecord & {
  mode: FreightLaneMode
  carrierSlug: string
  form: BookingFormSnapshot
  externalBookingId: string
  externalQuoteId: string
  quoteNumber: string
  quoteShortId: string
  customerNameSnapshot: string | null
  ownerUserId: string | null
  ownerName: string | null
}

export type BookingContainerConfig = {
  containerType: string
  qty: number | null
  weightKg: string | null
}

export type BookingCargoItem = {
  cargoType: string | null
  pieces: number | null
  weightKg: string | null
  volumeCbm: string | null
  chargeableWeightKg: string | null
  isHazmat: boolean
  notes: string | null
}

export type BookingCargoConfig = {
  containers: BookingContainerConfig[]
  cargos: BookingCargoItem[]
  freeDays: number | null
  vehicleType: string | null
}

/** Quote commercial, route, and cargo fields shown on booking detail. */
export type BookingQuoteContext = {
  originName: string | null
  originCode: string | null
  originCountry: string | null
  originViaName: string | null
  originViaCode: string | null
  destinationName: string | null
  destinationCode: string | null
  destinationCountry: string | null
  destinationViaName: string | null
  destinationViaCode: string | null
  incoterm: string | null
  commodity: string | null
  validFrom: string | null
  validTo: string | null
  displayCurrency: string | null
  cargoConfig: BookingCargoConfig
}

export type BookingDetailRow = BookingRow & BookingQuoteContext
