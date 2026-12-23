import type { FxRateTable } from "@workspace/fx"
import { foreignCurrencies, quoteRateTable } from "@workspace/quotes"

type Line = Parameters<typeof foreignCurrencies>[0][number]

type SavePayload = {
  chargeLines?: Line[]
  lanes?: Array<{ legs?: Array<{ chargeLines?: Line[] }> }>
}

/** Adds the rates the screen used, only for currencies this quote charges in. */
export function withQuoteRates(
  payload: Record<string, unknown>,
  table: FxRateTable | null
): Record<string, unknown> {
  if (!table) return payload
  const { chargeLines = [], lanes = [] } = payload as SavePayload
  const lines = [
    ...chargeLines,
    ...lanes.flatMap((lane) =>
      (lane.legs ?? []).flatMap((leg) => leg.chargeLines ?? [])
    ),
  ]
  const used = foreignCurrencies(lines, table.base)
  return {
    ...payload,
    fxRates: quoteRateTable(table.base, used, [table]).table,
  }
}
