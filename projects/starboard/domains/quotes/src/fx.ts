import type { FxRateTable } from "@workspace/fx/convert"

type AmountLine = {
  currency: string
  buyAmount?: number | string | null
  sellAmount?: number | string | null
}

/** Currencies that need a rate before these lines can be added up. */
export function foreignCurrencies(
  lines: readonly AmountLine[],
  base: string
): string[] {
  const codes = lines
    .filter((line) => Number(line.buyAmount) || Number(line.sellAmount))
    .map((line) => line.currency.trim().toUpperCase())
    .filter((code) => code !== base.trim().toUpperCase())
  return [...new Set(codes)].sort()
}

/**
 * Builds the table for a quote. Each currency comes from the first source that
 * has it for this base; the rest are reported as missing.
 */
export function quoteRateTable(
  base: string,
  currencies: readonly string[],
  sources: ReadonlyArray<FxRateTable | null | undefined>
): { table: FxRateTable; missing: string[] } {
  const code = base.trim().toUpperCase()
  const table: FxRateTable = { base: code, rates: {} }
  const missing: string[] = []

  for (const currency of currencies) {
    const source = sources.find(
      (item) => item?.base === code && item.rates[currency]
    )
    const rate = source?.rates[currency]
    if (rate) table.rates[currency] = rate
    else missing.push(currency)
  }
  return { table, missing }
}

/** Day of the newest rate in the table, or `null` when it holds none. */
export function ratesAsOf(table: FxRateTable): string | null {
  const dates = Object.values(table.rates).map((rate) => rate.date)
  return dates.sort().at(-1) ?? null
}
