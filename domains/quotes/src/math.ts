import type { ChargeLineInput, QuoteTotals } from "./types"

function toNumber(value: number | null | undefined): number {
  if (value == null || Number.isNaN(value)) return 0
  return value
}

/** Sum already-rated line amounts. Packs rate lines before calling this. */
export function sumChargeLines(lines: ChargeLineInput[]): QuoteTotals {
  let buy = 0
  let sell = 0
  for (const line of lines) {
    if (!line.includedInTotal) continue
    buy += toNumber(line.buyAmount)
    sell += toNumber(line.sellAmount)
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

/** Format a quantity for display/edit as a whole number. Empty input returns `"1"`. */
export function formatQuantity(
  value: string | number | null | undefined
): string {
  if (value == null) return "1"
  if (typeof value === "string" && !value.trim()) return "1"
  const amount = parseNumeric(value)
  if (!Number.isFinite(amount)) return "1"
  return String(Math.max(0, Math.round(amount)))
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
