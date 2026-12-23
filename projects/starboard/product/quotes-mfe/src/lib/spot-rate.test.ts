import type { SpotRate } from "@workspace/quotes/spot-link"
import { describe, expect, test } from "vite-plus/test"

import { spotRateOffer } from "./spot-rate-offers"
import {
  applySpotMessage,
  IDLE_SPOT_RATES,
  type SpotRatesState,
} from "./spot-rate-state"

const fx = {
  base: "USD",
  rates: {
    CNY: {
      rate: 8,
      date: "2026-12-23",
      fetchedAt: "2026-12-23T14:00:00.000Z",
    },
  },
}

const rate: SpotRate = {
  id: "one:1",
  carrierName: "ONE",
  productName: "ONE Quote",
  vesselName: null,
  voyageNumber: null,
  departure: "2026-12-28",
  arrival: null,
  transitDays: 14,
  viaPorts: [],
  charges: [
    {
      group: "origin",
      name: "Terminal handling",
      currency: "CNY",
      unitPrice: 800,
      quantity: 2,
      unit: "Per Eq",
      containerType: "40HC",
    },
    {
      group: "freight",
      name: "Ocean freight",
      currency: "USD",
      unitPrice: 1000,
      quantity: 2,
      unit: "Per Eq",
      containerType: "40HC",
    },
  ],
}

const route = { origin: "CNSHA", destination: "USLAX" }

describe("spotRateOffer", () => {
  test("totals every charge in the quote's currency, freight listed first", () => {
    const offer = spotRateOffer(rate, route, fx)

    expect(offer.buyAmount).toBe(2200)
    expect(offer.chargeLines.map((line) => line.name)).toEqual([
      "Ocean freight",
      "Terminal handling",
    ])
    expect(offer.chargeLines[1]).toMatchObject({
      kind: "surcharge",
      currency: "CNY",
      quantity: 2,
    })
  })

  test("gives no total while a rate is missing", () => {
    const offer = spotRateOffer(rate, route, { base: "USD", rates: {} })
    expect(offer.live?.total).toBeNull()
  })
})

describe("applySpotMessage", () => {
  const searching: SpotRatesState = { ...IDLE_SPOT_RATES, status: "searching" }
  const listed = applySpotMessage(searching, {
    type: "carriers",
    searching: [{ id: "one", name: "ONE" }],
    signedOut: [{ id: "oocl", name: "OOCL" }],
  })

  test("adds each carrier's rates as it answers", () => {
    const answered = applySpotMessage(listed, {
      type: "rates",
      carrierId: "one",
      rates: [rate],
    })

    expect(answered.rates).toHaveLength(1)
    expect(answered.carriers.map((carrier) => carrier.state)).toEqual([
      "found",
      "signed-out",
    ])
  })

  test("stops waiting when the whole search fails", () => {
    const failed = applySpotMessage(listed, {
      type: "failed",
      carrierId: null,
      message: "Could not get rates.",
    })

    expect(failed.status).toBe("done")
    expect(failed.carriers.map((carrier) => carrier.name)).toEqual(["OOCL"])
  })
})
