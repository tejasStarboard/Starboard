import {
  convertToBase,
  roundMoney,
  type FxRateTable,
} from "@workspace/fx/convert"
import {
  sumChargeLines as sumRatedChargeLines,
  type QuoteTotals,
} from "@workspace/quotes-kernel"

import type { ChargeLineInput } from "./charge-lines"

function toNumber(value: number | null | undefined): number {
  if (value == null || Number.isNaN(value)) return 0
  return value
}

/** Rate a freight line: `per_unit` multiplies by quantity; other methods use amounts as-is. */
export function lineAmounts(line: ChargeLineInput): {
  buy: number
  sell: number
} {
  if (!line.includedInTotal) {
    return { buy: 0, sell: 0 }
  }

  const qty =
    line.calcMethod === "per_unit" ? Math.max(toNumber(line.quantity), 0) : 1

  return {
    buy: toNumber(line.buyAmount) * qty,
    sell: toNumber(line.sellAmount) * qty,
  }
}

/** Totals in the currency of `fx.base`; lines in other currencies are converted. */
export function sumChargeLines(
  lines: ChargeLineInput[],
  fx: FxRateTable
): QuoteTotals {
  const convert = (amount: number, currency: string) => {
    if (amount === 0 || currency.trim().toUpperCase() === fx.base) return amount
    return roundMoney(convertToBase(amount, currency, fx), fx.base)
  }

  return sumRatedChargeLines(
    lines.map((line) => {
      const amounts = lineAmounts(line)
      return {
        buyAmount: convert(amounts.buy, line.currency),
        sellAmount: convert(amounts.sell, line.currency),
        includedInTotal: true,
      }
    })
  )
}
