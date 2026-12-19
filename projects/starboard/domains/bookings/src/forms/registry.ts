import {
  AbstractBookingCarrierForm,
  UnlistedCarrierForm,
  type BookingFormSnapshot,
} from "./abstract-booking-carrier-form"
import { CmaCgmBookingForm } from "./cma-cgm-booking-form"
import { EcuWorldwideBookingForm } from "./ecu-worldwide-booking-form"
import { HapagLloydBookingForm } from "./hapag-lloyd-booking-form"
import { HlsBookingForm } from "./hls-booking-form"
import { MaerskBookingForm } from "./maersk-booking-form"
import { MscBookingForm } from "./msc-booking-form"
import { OdysseyBookingForm } from "./odyssey-booking-form"
import { OneBookingForm } from "./one-booking-form"
import { OoclBookingForm } from "./oocl-booking-form"
import { VanguardBookingForm } from "./vanguard-booking-form"

export const CATALOG_CARRIERS = [
  { slug: "msc", name: "MSC", mode: "fcl" },
  { slug: "maersk", name: "Maersk", mode: "fcl" },
  { slug: "cma-cgm", name: "CMA CGM", mode: "fcl" },
  { slug: "hapag-lloyd", name: "Hapag-Lloyd", mode: "fcl" },
  { slug: "one", name: "ONE", mode: "fcl" },
  { slug: "oocl", name: "OOCL", mode: "fcl" },
  { slug: "hls", name: "HLS — Contract API (CargoLane)", mode: "fcl" },
  { slug: "ecu-worldwide", name: "ECU Worldwide", mode: "lcl" },
  { slug: "vanguard-logistics", name: "Vanguard Logistics", mode: "lcl" },
  { slug: "odyssey", name: "Odyssey", mode: "lcl" },
] as const

export function carriersForMode(mode: string) {
  return CATALOG_CARRIERS.filter((carrier) => carrier.mode === mode)
}

export function createCarrierForm(
  carrierSlug: string,
  snapshot?: Partial<BookingFormSnapshot>
): AbstractBookingCarrierForm {
  switch (carrierSlug) {
    case "msc":
      return MscBookingForm.fromSnapshot(snapshot ?? {})
    case "maersk":
      return MaerskBookingForm.fromSnapshot(snapshot ?? {})
    case "cma-cgm":
      return CmaCgmBookingForm.fromSnapshot(snapshot ?? {})
    case "hapag-lloyd":
      return HapagLloydBookingForm.fromSnapshot(snapshot ?? {})
    case "one":
      return OneBookingForm.fromSnapshot(snapshot ?? {})
    case "oocl":
      return OoclBookingForm.fromSnapshot(snapshot ?? {})
    case "hls":
      return HlsBookingForm.fromSnapshot(snapshot ?? {})
    case "ecu-worldwide":
      return EcuWorldwideBookingForm.fromSnapshot(snapshot ?? {})
    case "vanguard-logistics":
      return VanguardBookingForm.fromSnapshot(snapshot ?? {})
    case "odyssey":
      return OdysseyBookingForm.fromSnapshot(snapshot ?? {})
    default:
      return new UnlistedCarrierForm(carrierSlug || "unlisted", snapshot)
  }
}
