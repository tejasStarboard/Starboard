import type { RateOffer } from "@workspace/quotes"

import type { OffersDao } from "./offers.dao"

const FIXTURES: RateOffer[] = [
  {
    id: "network_offer_rot_nyc",
    source: "network",
    carrierName: null,
    vendorName: "Partner Forwarder NL",
    origin: "NLRTM",
    destination: "USNYC",
    currency: "USD",
    buyAmount: 2100,
    transitDaysMin: 12,
    transitDaysMax: 16,
    chargeLines: [
      {
        name: "Partner ocean freight",
        kind: "freight",
        currency: "USD",
        buyAmount: 2100,
        isBaseFreight: true,
        sourceChargeId: "network_ofr_1",
      },
      {
        name: "Handling",
        kind: "accessorial",
        currency: "USD",
        buyAmount: 85,
        sourceChargeId: "network_hdl_1",
      },
    ],
  },
]

export class InMemoryOffersDao implements OffersDao {
  async search(input: {
    origin?: string | null
    destination?: string | null
  }): Promise<RateOffer[]> {
    const origin = input.origin?.trim().toUpperCase()
    const destination = input.destination?.trim().toUpperCase()
    return FIXTURES.filter((row) => {
      if (origin && row.origin !== origin) return false
      if (destination && row.destination !== destination) return false
      return true
    })
  }
}
