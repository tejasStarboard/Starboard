import { FxError, type FxRatesPort, type FxRateTable } from "@workspace/fx"
import { describe, expect, test, vi } from "vite-plus/test"

import { resolveQuoteRates } from "./quote-fx.service"

const rate = (value: number) => ({
  rate: value,
  date: "2026-12-23",
  fetchedAt: "2026-12-23T14:00:00.000Z",
})

function source(rates: FxRateTable["rates"], error?: Error) {
  const getRates = vi.fn(async () => {
    if (error) throw error
    return { base: "USD", rates }
  })
  return { fx: { getRates } as unknown as FxRatesPort, getRates }
}

const lines = ["USD", "CNY", "EUR"].map((currency) => ({
  currency,
  buyAmount: "10",
  sellAmount: "12",
}))

describe("resolveQuoteRates", () => {
  test("prefers the screen, then the quote, then current rates", async () => {
    const { fx, getRates } = source({ EUR: rate(0.9) })

    const table = await resolveQuoteRates(fx, {
      base: "USD",
      lines,
      screen: { base: "USD", rates: { CNY: rate(7) } },
      saved: { base: "USD", rates: { CNY: rate(6) } },
    })

    expect(table.rates).toEqual({ CNY: rate(7), EUR: rate(0.9) })
    expect(getRates).toHaveBeenCalledWith({
      base: "USD",
      currencies: ["EUR"],
    })
  })

  test("needs no rates when the quote already holds them", async () => {
    const { fx, getRates } = source({})
    const saved = { base: "USD", rates: { CNY: rate(6), EUR: rate(0.8) } }

    await expect(
      resolveQuoteRates(fx, { base: "USD", lines, saved })
    ).resolves.toEqual(saved)
    expect(getRates).not.toHaveBeenCalled()
  })

  test("refuses to total a currency it has no rate for", async () => {
    const { fx } = source({}, new FxError("unavailable", "down"))

    await expect(
      resolveQuoteRates(fx, { base: "USD", lines })
    ).rejects.toMatchObject({
      code: "invalid",
      message: "No exchange rate for CNY, EUR right now. Try again.",
    })
  })
})
