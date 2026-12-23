import { describe, expect, test } from "vite-plus/test"

import { showsQuote } from "@/link/quote-inputs"
import { toQuotePrefill } from "@/quote/quote-prefill"

describe("showsQuote", () => {
  test("accepts only the quote's own page in the web app", () => {
    const app = "http://localhost:5100"
    expect(showsQuote(`${app}/quotes/q1`, "q1")).toBe(true)
    expect(showsQuote(`${app}/quotes/q1?lane=2#rates`, "q1")).toBe(true)
    expect(showsQuote(`${app}/quotes/q2`, "q1")).toBe(false)
    expect(showsQuote(`${app}/quotes`, "q1")).toBe(false)
    expect(showsQuote("https://example.com/quotes/q1", "q1")).toBe(false)
    expect(showsQuote(undefined, "q1")).toBe(false)
  })
})

describe("toQuotePrefill", () => {
  const quote = {
    quoteId: "q1",
    originCode: "CNSHA",
    destinationCode: "",
    containers: [
      { containerType: "20GP", qty: 2, weightKg: 8000 },
      { containerType: "Pallet", qty: 1, weightKg: 100 },
    ],
    spot: { on: false, departsFrom: "2026-12-24", searchedAt: null },
  }

  test("keeps the containers carriers can price", () => {
    expect(toQuotePrefill(quote)).toEqual({
      origin: "CNSHA",
      destination: "",
      containers: [{ containerType: "20GP", qty: 2, weightKg: 8000 }],
    })
  })

  test("falls back to the usual container when the quote has none", () => {
    const { containers } = toQuotePrefill({ ...quote, containers: [] })
    expect(containers).toEqual([
      { containerType: "40HC", qty: 1, weightKg: 10000 },
    ])
  })
})
