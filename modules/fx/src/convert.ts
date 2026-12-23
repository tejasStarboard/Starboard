import { FxError } from "./errors"
import type { FxOverrides, FxRateTable } from "./port"

export type { FxRate, FxRateTable } from "./port"
export { FxError } from "./errors"

export function currencyCode(value: string): string {
  const code = value.trim().toUpperCase()
  if (!/^[A-Z]{3}$/.test(code)) {
    throw new FxError("unsupported_currency", `Invalid currency: ${value}`)
  }
  return code
}

/** Decimal places the currency is normally written with: USD 2, JPY 0, KWD 3. */
export function minorUnits(currency: string): number {
  const format = new Intl.NumberFormat("en", {
    style: "currency",
    currency: currencyCode(currency),
  })
  return format.resolvedOptions().maximumFractionDigits ?? 2
}

/** Rounds half away from zero to the currency's decimal places. */
export function roundMoney(amount: number, currency: string): number {
  const factor = 10 ** minorUnits(currency)
  const rounded = Math.round((Math.abs(amount) + Number.EPSILON) * factor)
  return (Math.sign(amount) * rounded) / factor
}

/**
 * Converts an amount into the table's base currency, unrounded.
 * Throws when there is no rate, so an amount is never counted 1:1 by mistake.
 */
export function convertToBase(
  amount: number,
  currency: string,
  table: FxRateTable
): number {
  if (!Number.isFinite(amount)) {
    throw new FxError("invalid_amount", `Invalid amount: ${amount}`)
  }
  const code = currencyCode(currency)
  if (code === table.base) return amount

  const entry = table.rates[code]
  if (!entry) {
    throw new FxError(
      "unsupported_currency",
      `No exchange rate from ${code} to ${table.base}`
    )
  }
  return amount / entry.rate
}

/** Returns a copy of the table with manual rates in place of fetched ones. */
export function withOverrides(
  table: FxRateTable,
  overrides: FxOverrides,
  date: string
): FxRateTable {
  const rates = { ...table.rates }
  const fetchedAt = new Date().toISOString()
  for (const [currency, rate] of Object.entries(overrides)) {
    const code = currencyCode(currency)
    if (!Number.isFinite(rate) || rate <= 0) {
      throw new FxError("invalid_amount", `Invalid rate for ${code}: ${rate}`)
    }
    if (code !== table.base)
      rates[code] = { rate, date, fetchedAt, manual: true }
  }
  return { base: table.base, rates }
}
