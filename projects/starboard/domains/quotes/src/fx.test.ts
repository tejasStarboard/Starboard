import { describe, expect, test } from "vite-plus/test"

import { foreignCurrencies, quoteRateTable, ratesAsOf } from "./fx"

const rate = (value: number, date = "2026-12-23") => ({
  rate: value,
  date,
  fetchedAt: `${date}T14:00:00.000Z`,
})

describe("quote rates", () => {
  test("lists only the currencies that need a rate", () => {
    const lines = [
      { currency: "usd", buyAmount: 1, sellAmount: 1 },
      { currency: "CNY", buyAmount: "5", sellAmount: null },
      { currency: "EUR", buyAmount: 0, sellAmount: "0" },
    ]
    expect(foreignCurrencies(lines, "USD")).toEqual(["CNY"])
  })

  test("takes each rate from the first source for the same base", () => {
    const screen = { base: "USD", rates: { CNY: rate(7) } }
    const saved = {
      base: "USD",
      rates: { CNY: rate(6), EUR: rate(0.9, "2026-12-01") },
    }
    const otherBase = { base: "GBP", rates: { AED: rate(4.6) } }

    const result = quoteRateTable(
      "USD",
      ["AED", "CNY", "EUR"],
      [screen, saved, otherBase]
    )

    expect(result.table.rates).toEqual({
      CNY: rate(7),
      EUR: rate(0.9, "2026-12-01"),
    })
    expect(result.missing).toEqual(["AED"])
    expect(ratesAsOf(result.table)).toBe("2026-12-23")
  })
})
