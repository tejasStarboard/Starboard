import type { ChargeLineInput, QuoteTotals } from "./types"

function toNumber(value: number | null | undefined): number {
  if (value == null || Number.isNaN(value)) return 0
  return value
}

/** Line contribution using flat sell/buy amounts (Phase 0). */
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

export function sumChargeLines(lines: ChargeLineInput[]): QuoteTotals {
  let buy = 0
  let sell = 0
  for (const line of lines) {
    const amounts = lineAmounts(line)
    buy += amounts.buy
    sell += amounts.sell
  }
  const margin = sell - buy
  const marginPct = sell === 0 ? null : margin / sell
  return { buy, sell, margin, marginPct }
}

/** Round a display amount to cents (2 decimal places). */
function roundCents(amount: number): number {
  if (!Number.isFinite(amount)) return 0
  return Math.round((amount + Number.EPSILON) * 100) / 100
}

/**
 * Format a cost for display/edit without currency — always 2 decimal places.
 * Empty / non-numeric input returns `"0.00"`.
 */
export function formatAmount(
  value: string | number | null | undefined
): string {
  return roundCents(parseNumeric(value)).toFixed(2)
}

export function formatMoney(
  amount: number,
  currency: string,
  locale = "en-US"
): string {
  const rounded = roundCents(amount)
  try {
    return new Intl.NumberFormat(locale, {
      style: "currency",
      currency,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(rounded)
  } catch {
    return `${rounded.toFixed(2)} ${currency}`
  }
}

export function parseNumeric(
  value: string | number | null | undefined
): number {
  if (value == null) return 0
  if (typeof value === "number") return Number.isFinite(value) ? value : 0
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : 0
}

export function toNumericString(value: number): string {
  return value.toFixed(4)
}
