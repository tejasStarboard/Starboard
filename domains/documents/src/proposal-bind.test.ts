import { describe, expect, test } from "vite-plus/test"

import { proposalPriceRows, type ProposalBindSource } from "./proposal-bind"

const source: ProposalBindSource = {
  quote: { displayCurrency: "USD" },
  lanes: [{}],
  chargeLines: [
    {
      name: "Ocean Freight",
      currency: "USD",
      sellAmount: "100",
      isBaseFreight: true,
    },
    { name: "Terminal handling", currency: "CNY", sellAmount: "700" },
  ],
}

const rows = (fxRates?: ProposalBindSource["quote"]["fxRates"]) =>
  proposalPriceRows({ ...source, quote: { ...source.quote, fxRates } })

describe("proposalPriceRows", () => {
  test("prints other currencies converted to the quote's", () => {
    const [row] = rows({
      base: "USD",
      rates: {
        CNY: {
          rate: 7,
          date: "2026-12-23",
          fetchedAt: "2026-12-23T14:00:00.000Z",
        },
      },
    })

    expect(row).toMatchObject({
      extraAmounts: "100.00 USD",
      subtotal: "200.00 USD",
    })
  })

  test("keeps the real currency and no subtotal without a rate", () => {
    const [row] = rows()

    expect(row).toMatchObject({
      extraAmounts: "700.00 CNY",
      subtotal: "-",
    })
  })
})
