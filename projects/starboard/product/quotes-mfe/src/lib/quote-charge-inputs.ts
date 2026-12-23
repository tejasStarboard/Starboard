import {
  convertToBase,
  roundMoney,
  type FxRateTable,
} from "@workspace/fx/convert"
import { formatMoney, parseNumeric } from "@workspace/quotes"

import {
  lineQuantity,
  type ChargeLineDraft,
} from "@/components/rates/rate-option-model"

/** Drafts as the quote totals expect them. */
export function chargeInputs(lines: readonly ChargeLineDraft[]) {
  return lines.map((line) => ({
    currency: line.currency,
    buyAmount: parseNumeric(line.buyAmount),
    sellAmount: parseNumeric(line.sellAmount),
    quantity: lineQuantity(line),
    calcMethod: "per_unit",
    includedInTotal: line.includedInTotal,
  }))
}

/** A line total in the quote's currency, or a dash while its rate is missing. */
export function quotedMoney(
  amount: number,
  currency: string,
  fx: FxRateTable
): string {
  const code = currency.trim().toUpperCase() || fx.base
  if (amount === 0 || code === fx.base) return formatMoney(amount, fx.base)
  if (!fx.rates[code]) return "—"
  return formatMoney(
    roundMoney(convertToBase(amount, code, fx), fx.base),
    fx.base
  )
}
