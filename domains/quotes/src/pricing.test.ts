import { describe, expect, test } from "vite-plus/test"

import {
  DEFAULT_MARGIN_PCT,
  applySellFromBuy,
  applyTierToBuy,
  clampSellToTier,
  marginPctOfSell,
  normalizeMarginMode,
  roundMoney,
  seedDialFromTier,
} from "./pricing"

describe("normalizeMarginMode", () => {
  test("only amount is amount; everything else is percentage", () => {
    expect(normalizeMarginMode("amount")).toBe("amount")
    expect(normalizeMarginMode("percentage")).toBe("percentage")
    expect(normalizeMarginMode("PERCENTAGE")).toBe("percentage")
    expect(normalizeMarginMode(null)).toBe("percentage")
    expect(normalizeMarginMode(undefined)).toBe("percentage")
  })
})

describe("applySellFromBuy", () => {
  test("percentage dial adds percent of buy (10% default)", () => {
    expect(
      applySellFromBuy(100, { mode: "percentage", value: DEFAULT_MARGIN_PCT })
    ).toBe(110)
  })

  test("amount dial adds flat profit", () => {
    expect(applySellFromBuy(100, { mode: "amount", value: 50 })).toBe(150)
  })

  test("non-finite or negative buy yields 0", () => {
    expect(applySellFromBuy(-10, { mode: "percentage", value: 10 })).toBe(0)
    expect(
      applySellFromBuy(Number.NaN, { mode: "percentage", value: 10 })
    ).toBe(0)
  })
})

describe("clampSellToTier", () => {
  test("raises sell to satisfy min margin% of sell", () => {
    // margin% of sell = (sell-buy)/sell; min 10% ⇒ sell >= buy / 0.9
    const next = clampSellToTier(100, 100, {
      minMarginPct: 10,
      maxMarginPct: null,
    })
    expect(next).toBeCloseTo(100 / 0.9, 4)
  })

  test("lowers sell to satisfy max margin% of sell", () => {
    // max 40% of sell ⇒ sell <= buy / 0.6
    const next = clampSellToTier(100, 300, {
      minMarginPct: null,
      maxMarginPct: 40,
    })
    expect(next).toBeCloseTo(100 / 0.6, 4)
  })

  test("keeps sell when within bounds", () => {
    expect(
      clampSellToTier(100, 125, { minMarginPct: 10, maxMarginPct: 40 })
    ).toBe(125)
  })

  test("null constraints leave sell unchanged (rounded)", () => {
    expect(
      clampSellToTier(100, 120, { minMarginPct: null, maxMarginPct: null })
    ).toBe(120)
  })

  test("zero buy and sell returns 0", () => {
    expect(clampSellToTier(0, 0, { minMarginPct: 10, maxMarginPct: 40 })).toBe(
      0
    )
  })
})

describe("seedDialFromTier / applyTierToBuy", () => {
  test("null tier seeds the 10% product default", () => {
    expect(seedDialFromTier(null)).toEqual({
      mode: "percentage",
      value: DEFAULT_MARGIN_PCT,
    })
    const priced = applyTierToBuy(1000, null)
    expect(priced.sell).toBe(1100)
    expect(priced.marginSource).toBe("tier")
    expect(priced.dial).toEqual({ mode: "percentage", value: 10 })
  })

  test("percentage tier stamps dial and sell", () => {
    const priced = applyTierToBuy(200, {
      marginMode: "percentage",
      marginValue: 15,
      minMarginPct: null,
      maxMarginPct: null,
    })
    expect(priced.sell).toBe(230)
    expect(priced.dial).toEqual({ mode: "percentage", value: 15 })
  })

  test("amount tier adds fixed profit", () => {
    const priced = applyTierToBuy(200, {
      marginMode: "amount",
      marginValue: 25,
      minMarginPct: null,
      maxMarginPct: null,
    })
    expect(priced.sell).toBe(225)
    expect(priced.dial.mode).toBe("amount")
  })

  test("tier min/max clamps after dial apply", () => {
    // 5% dial on 100 ⇒ 105, but min margin% of sell 20 ⇒ sell >= 125
    const priced = applyTierToBuy(100, {
      marginMode: "percentage",
      marginValue: 5,
      minMarginPct: 20,
      maxMarginPct: null,
    })
    expect(priced.sell).toBeCloseTo(100 / 0.8, 4)
  })

  test("non-finite tier marginValue falls back to default 10%", () => {
    expect(
      seedDialFromTier({
        marginMode: "percentage",
        marginValue: Number.NaN,
        minMarginPct: null,
        maxMarginPct: null,
      }).value
    ).toBe(DEFAULT_MARGIN_PCT)
  })
})

describe("marginPctOfSell / roundMoney", () => {
  test("marginPctOfSell is null when sell is 0", () => {
    expect(marginPctOfSell(10, 0)).toBeNull()
    expect(marginPctOfSell(100, 125)).toBeCloseTo(20, 6)
  })

  test("roundMoney uses 4 decimal places", () => {
    expect(roundMoney(1.23456)).toBe(1.2346)
    expect(roundMoney(1.23454)).toBe(1.2345)
  })
})
