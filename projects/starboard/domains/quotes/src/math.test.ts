import { describe, expect, test } from "vite-plus/test"

import type { ChargeLineInput } from "./charge-lines"
import { lineAmounts, sumChargeLines } from "./math"

function line(
  partial: Partial<ChargeLineInput> &
    Pick<ChargeLineInput, "buyAmount" | "sellAmount">
): ChargeLineInput {
  return {
    currency: "USD",
    quantity: null,
    calcMethod: "flat",
    includedInTotal: true,
    ...partial,
  }
}

describe("lineAmounts", () => {
  test("excludes lines with includedInTotal=false from contribution", () => {
    expect(
      lineAmounts(
        line({
          buyAmount: 100,
          sellAmount: 120,
          includedInTotal: false,
        })
      )
    ).toEqual({ buy: 0, sell: 0 })
  })

  test("flat lines use buy/sell as-is", () => {
    expect(
      lineAmounts(
        line({ buyAmount: 1800, sellAmount: 2000, calcMethod: "flat" })
      )
    ).toEqual({ buy: 1800, sell: 2000 })
  })

  test("per_unit multiplies by quantity", () => {
    expect(
      lineAmounts(
        line({
          buyAmount: 2.4,
          sellAmount: 3,
          quantity: 100,
          calcMethod: "per_unit",
        })
      )
    ).toEqual({ buy: 240, sell: 300 })
  })

  test("per_unit with null/negative quantity treats qty as 0", () => {
    expect(
      lineAmounts(
        line({
          buyAmount: 10,
          sellAmount: 12,
          quantity: null,
          calcMethod: "per_unit",
        })
      )
    ).toEqual({ buy: 0, sell: 0 })

    expect(
      lineAmounts(
        line({
          buyAmount: 10,
          sellAmount: 12,
          quantity: -5,
          calcMethod: "per_unit",
        })
      )
    ).toEqual({ buy: 0, sell: 0 })
  })

  test("null amounts contribute 0", () => {
    expect(lineAmounts(line({ buyAmount: null, sellAmount: null }))).toEqual({
      buy: 0,
      sell: 0,
    })
  })
})

describe("sumChargeLines", () => {
  test("mixes flat and per_unit lines", () => {
    const totals = sumChargeLines([
      line({ buyAmount: 100, sellAmount: 110, calcMethod: "flat" }),
      line({
        buyAmount: 2,
        sellAmount: 2.5,
        quantity: 10,
        calcMethod: "per_unit",
      }),
    ])
    expect(totals.buy).toBe(120)
    expect(totals.sell).toBe(135)
  })
})
