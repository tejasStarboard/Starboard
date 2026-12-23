import type { CarrierId } from "@/carriers/catalog"
import type { FclRateAdapter } from "@/rates/fcl/types"
import { searchMaerskRatesFromPage } from "@/rates/maersk/search"
import { searchOneRatesFromPage } from "@/rates/one/search"
import { searchOoclRatesFromPage } from "@/rates/oocl/search"

const FCL_RATE_ADAPTERS: Partial<Record<CarrierId, FclRateAdapter>> = {
  maersk: {
    carrierId: "maersk",
    searchFromPage: searchMaerskRatesFromPage,
  },
  oocl: {
    carrierId: "oocl",
    searchFromPage: searchOoclRatesFromPage,
  },
  one: {
    carrierId: "one",
    searchFromPage: searchOneRatesFromPage,
  },
}

export function getFclRateAdapter(carrierId: CarrierId): FclRateAdapter | null {
  return FCL_RATE_ADAPTERS[carrierId] ?? null
}

export function fclRateCarrierIds(): CarrierId[] {
  return Object.keys(FCL_RATE_ADAPTERS) as CarrierId[]
}
