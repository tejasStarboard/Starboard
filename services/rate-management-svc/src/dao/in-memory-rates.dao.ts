import type { RateOffer } from "@workspace/quotes"

import type { RatesDao } from "./rates.dao"

const FIXTURES: RateOffer[] = [
  {
    id: "rate_fixture_sha_lax_fcl",
    source: "rate",
    carrierName: "Ocean Line Demo",
    vendorName: null,
    origin: "CNSHA",
    destination: "USLAX",
    currency: "USD",
    buyAmount: 1800,
    transitDaysMin: 14,
    transitDaysMax: 18,
    chargeLines: [
      {
        name: "Ocean freight",
        kind: "freight",
        code: "OFR",
        currency: "USD",
        buyAmount: 1800,
        isBaseFreight: true,
        sourceChargeId: "sheet_ofr_1",
      },
      {
        name: "Bunker surcharge",
        kind: "surcharge",
        code: "BAF",
        currency: "USD",
        buyAmount: 120,
        sourceChargeId: "sheet_baf_1",
      },
      {
        name: "Documentation fee",
        kind: "fee",
        code: "DOC",
        currency: "USD",
        buyAmount: 45,
        sourceChargeId: "sheet_doc_1",
      },
    ],
  },
  {
    id: "rate_fixture_ams_jfk_air",
    source: "rate",
    carrierName: "Air Cargo Demo",
    vendorName: null,
    origin: "AMS",
    destination: "JFK",
    currency: "USD",
    buyAmount: 2.4,
    transitDaysMin: 2,
    transitDaysMax: 3,
    chargeLines: [
      {
        name: "Air freight",
        kind: "freight",
        code: "AFR",
        currency: "USD",
        buyAmount: 2.4,
        unit: "kg",
        quantity: 100,
        isBaseFreight: true,
        sourceChargeId: "sheet_afr_1",
      },
      {
        name: "Fuel surcharge",
        kind: "surcharge",
        code: "FSC",
        currency: "USD",
        buyAmount: 0.35,
        unit: "kg",
        quantity: 100,
        sourceChargeId: "sheet_fsc_1",
      },
    ],
  },
]

export class InMemoryRatesDao implements RatesDao {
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
