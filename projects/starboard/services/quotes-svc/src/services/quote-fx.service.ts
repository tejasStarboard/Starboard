import { FxError, type FxRatesPort, type FxRateTable } from "@workspace/fx"
import { foreignCurrencies, quoteRateTable } from "@workspace/quotes"

import type { QuoteDetail } from "../dao/quote.dao"
import { QuoteServiceError } from "./quote-service-error"

type RatedLine = Parameters<typeof foreignCurrencies>[0][number]

export function allChargeLines(detail: QuoteDetail) {
  return [
    ...detail.lanes.flatMap((lane) =>
      lane.legs.flatMap((leg) => leg.chargeLines)
    ),
    ...detail.chargeLines,
  ]
}

/**
 * Rates for a quote, in order of preference: what the user's screen showed,
 * what the quote already holds, then the current shared rates.
 */
export async function resolveQuoteRates(
  fx: FxRatesPort,
  input: {
    base: string
    lines: readonly RatedLine[]
    screen?: FxRateTable | null
    saved?: FxRateTable | null
  }
): Promise<FxRateTable> {
  const { table, missing } = quoteRateTable(
    input.base,
    foreignCurrencies(input.lines, input.base),
    [input.screen, input.saved]
  )
  if (missing.length === 0) return table

  try {
    const current = await fx.getRates({
      base: table.base,
      currencies: missing,
    })
    return { base: table.base, rates: { ...table.rates, ...current.rates } }
  } catch (error) {
    if (!(error instanceof FxError)) throw error
    throw new QuoteServiceError(
      "invalid",
      error.code === "unavailable"
        ? `No exchange rate for ${missing.join(", ")} right now. Try again.`
        : error.message
    )
  }
}
