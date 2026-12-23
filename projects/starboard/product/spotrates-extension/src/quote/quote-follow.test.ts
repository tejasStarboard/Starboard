import type { SpotQuoteInputs } from "@workspace/quotes/spot-link"
import { describe, expect, test } from "vite-plus/test"

import {
  followQuote,
  isQuoteSearch,
  quoteSearchKey,
} from "@/quote/quote-follow"
import { toQuotePrefill } from "@/quote/quote-prefill"

function quote(spot: Partial<SpotQuoteInputs["spot"]> = {}): SpotQuoteInputs {
  return {
    quoteId: "q1",
    originCode: "CNSHA",
    destinationCode: "NLRTM",
    containers: [{ containerType: "40HC", qty: 1, weightKg: 10000 }],
    spot: {
      on: true,
      departsFrom: "2026-12-24",
      searchedAt: 100_000,
      ...spot,
    },
  }
}

const shown = { key: quoteSearchKey(quote()), at: 100_000 }

describe("isQuoteSearch", () => {
  test("counts only the quote's own route and containers", () => {
    const form = toQuotePrefill(quote())
    expect(isQuoteSearch(form, quote())).toBe(true)
    expect(isQuoteSearch({ ...form, destination: "DEHAM" }, quote())).toBe(
      false
    )
    // The panel filled in a default container the quote does not have.
    expect(isQuoteSearch(form, { ...quote(), containers: [] })).toBe(false)
  })
})

describe("followQuote", () => {
  test("never searches while spot rates are off", () => {
    const off = quote({ on: false, searchedAt: null })
    expect(followQuote(off, null)).toEqual({ type: "keep" })
    expect(followQuote(off, shown)).toEqual({ type: "clear" })
  })

  test("shows the page's search", () => {
    expect(followQuote(quote(), null)).toEqual({
      type: "follow",
      since: 100_000,
    })
    expect(followQuote(quote(), shown)).toEqual({ type: "keep" })
  })

  test("shows it again when the page searches again", () => {
    expect(followQuote(quote({ searchedAt: 200_000 }), shown)).toEqual({
      type: "follow",
      since: 200_000,
    })
  })

  test("drops results the page has no search for", () => {
    const moved = { ...quote({ searchedAt: null }), destinationCode: "DEHAM" }
    expect(followQuote(moved, shown)).toEqual({ type: "clear" })
  })
})
