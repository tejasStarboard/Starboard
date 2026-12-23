import { fxRateTableSchema, type FxRateTable } from "@workspace/fx"
import { ratesAsOf } from "@workspace/quotes"

/** Column values for the rates a quote's totals were calculated with. */
export function fxColumns(table: FxRateTable | null | undefined) {
  const day = table ? ratesAsOf(table) : null
  return {
    fxRates: day ? table : null,
    fxAsOf: day ? new Date(`${day}T00:00:00Z`) : null,
  }
}

export function readFxRates(value: unknown): FxRateTable | null {
  const parsed = fxRateTableSchema.safeParse(value)
  return parsed.success ? parsed.data : null
}
