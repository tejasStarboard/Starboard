import { describe, expect, test } from "vite-plus/test"

import {
  formatAmount,
  formatQuantity,
  formatMoney,
  parseNumeric,
  sumChargeLines,
  toNumericString,
} from "./math"
import type { ChargeLineInput } from "./types"

function line(
  partial: Partial<ChargeLineInput> &
    Pick<ChargeLineInput, "buyAmount" | "sellAmount">
): ChargeLineInput {
  return {
    includedInTotal: true,
    ...partial,
  }
}

describe("sumChargeLines", () => {
  test("sums included rated lines and skips excluded ones", () => {
    const totals = sumChargeLines([
      line({ buyAmount: 1800, sellAmount: 2000 }),
      line({ buyAmount: 120, sellAmount: 150 }),
      line({
        buyAmount: 999,
        sellAmount: 999,
        includedInTotal: false,
      }),
    ])
    expect(totals.buy).toBe(1920)
    expect(totals.sell).toBe(2150)
    expect(totals.margin).toBe(230)
    expect(totals.marginPct).toBeCloseTo(230 / 2150, 6)
  })

  test("marginPct is null when sell total is 0", () => {
    const totals = sumChargeLines([
      line({ buyAmount: 0, sellAmount: 0 }),
      line({
        buyAmount: 50,
        sellAmount: 60,
        includedInTotal: false,
      }),
    ])
    expect(totals).toEqual({
      buy: 0,
      sell: 0,
      margin: 0,
      marginPct: null,
    })
  })
})

describe("parseNumeric / toNumericString / formatMoney", () => {
  test("parseNumeric coerces strings and guards NaN", () => {
    expect(parseNumeric("12.5")).toBe(12.5)
    expect(parseNumeric(7)).toBe(7)
    expect(parseNumeric(null)).toBe(0)
    expect(parseNumeric(undefined)).toBe(0)
    expect(parseNumeric("nope")).toBe(0)
    expect(parseNumeric(Number.NaN)).toBe(0)
  })

  test("toNumericString uses 4 decimal places", () => {
    expect(toNumericString(10)).toBe("10.0000")
    expect(toNumericString(2.4)).toBe("2.4000")
  })

  test("formatQuantity uses a whole number", () => {
    expect(formatQuantity("1.0000")).toBe("1")
    expect(formatQuantity(2.4)).toBe("2")
    expect(formatQuantity("2.6")).toBe("3")
    expect(formatQuantity("")).toBe("1")
    expect(formatQuantity(null)).toBe("1")
    expect(formatQuantity(0)).toBe("0")
  })

  test("formatAmount uses 2 decimal places", () => {
    expect(formatAmount(12.345)).toBe("12.35")
    expect(formatAmount(12.344)).toBe("12.34")
    expect(formatAmount(12)).toBe("12.00")
    expect(formatAmount("1800.0000")).toBe("1800.00")
    expect(formatAmount(null)).toBe("0.00")
  })

  test("formatMoney renders currency or falls back", () => {
    expect(formatMoney(12.5, "USD")).toMatch(/\$12\.50/)
    expect(formatMoney(12, "USD")).toMatch(/\$12\.00/)
    expect(formatMoney(12.345, "USD")).toMatch(/\$12\.35/)
    expect(formatMoney(12.5, "NOT_A_CURRENCY")).toBe("12.50 NOT_A_CURRENCY")
  })
})
