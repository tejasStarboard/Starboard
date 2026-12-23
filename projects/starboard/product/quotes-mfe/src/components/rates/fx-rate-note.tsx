import { Button } from "@workspace/ui/components/button"

import { FxRatesHoverCard } from "@/components/rates/fx-rates-hover-card"
import type { QuoteFx } from "@/hooks/use-quote-fx"

/** Exchange rates behind a converted total, and what needs attention. */
export function FxRateNote({
  fx,
  currencies,
  disabled,
}: {
  fx: QuoteFx
  currencies: string[]
  disabled: boolean
}) {
  if (currencies.length === 0) return null

  const missing = currencies.filter((code) => !fx.table.rates[code])
  const canUpdate =
    !disabled && !fx.updated && currencies.some((code) => fx.newer[code])

  return (
    <div className="mt-auto flex flex-col items-start gap-2 text-xs">
      {missing.length > 0 ? (
        <span role="status" className="text-destructive">
          No exchange rate for {missing.join(", ")} yet
        </span>
      ) : null}
      {/* As tall as the Total Sell line, so the two sit level. */}
      <div className="flex min-h-6 flex-wrap items-center gap-3">
        <FxRatesHoverCard fx={fx} currencies={currencies} />
        {canUpdate ? (
          <Button type="button" size="xs" variant="ghost" onClick={fx.update}>
            Update exchange rates
          </Button>
        ) : null}
      </div>
    </div>
  )
}
