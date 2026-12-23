import { InfoIcon } from "@phosphor-icons/react"
import { formatMoney } from "@workspace/quotes"
import { Button } from "@workspace/ui/components/button"
import { ButtonGroup } from "@workspace/ui/components/button-group"
import { Input } from "@workspace/ui/components/input"
import { QUIET_CONTROL, quietFieldEvents } from "@workspace/ui/lib/quiet-field"
import { cn } from "@workspace/ui/lib/utils"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@workspace/ui/components/tooltip"

import { FxRateNote } from "@/components/rates/fx-rate-note"
import type { RateOption } from "@/components/rates/rate-option-model"
import type { QuoteFx } from "@/hooks/use-quote-fx"

export function RateOptionTotals({
  option,
  currency,
  totals,
  markupMode,
  markupDisplay,
  totalSell,
  fx,
  foreign,
  unrated,
  disabled,
  onTransitChange,
  onMarkupMode,
  onMarkupInput,
}: {
  option: RateOption
  currency: string
  totals: { buy: number; sell: number }
  markupMode: "amount" | "percent"
  markupDisplay: string
  totalSell: number
  fx: QuoteFx
  /** Currencies on this option other than the quote's. */
  foreign: string[]
  unrated: boolean
  disabled: boolean
  onTransitChange: (patch: {
    transitDaysMin?: string
    transitDaysMax?: string
  }) => void
  onMarkupMode: (mode: "amount" | "percent") => void
  onMarkupInput: (value: string) => void
}) {
  return (
    <div className="flex flex-col gap-4 border-t bg-muted/20 px-4 py-3 sm:flex-row sm:items-stretch sm:justify-between">
      <div className="flex min-w-0 flex-1 flex-col items-start gap-3">
        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          <span className="text-xs tracking-wide uppercase">Transit time</span>
          <Input
            value={option.transitDaysMin}
            disabled={disabled}
            inputMode="numeric"
            placeholder="Min"
            aria-label="Transit days min"
            className={cn(QUIET_CONTROL, "w-12 px-1 text-center")}
            {...quietFieldEvents}
            onChange={(event) =>
              onTransitChange({ transitDaysMin: event.target.value })
            }
          />
          <span>–</span>
          <Input
            value={option.transitDaysMax}
            disabled={disabled}
            inputMode="numeric"
            placeholder="Max"
            aria-label="Transit days max"
            className={cn(QUIET_CONTROL, "w-12 px-1 text-center")}
            {...quietFieldEvents}
            onChange={(event) =>
              onTransitChange({ transitDaysMax: event.target.value })
            }
          />
          <span>days</span>
        </div>
        <FxRateNote fx={fx} currencies={foreign} disabled={disabled} />
      </div>

      <div className="flex w-full flex-col gap-2 sm:w-full sm:max-w-sm">
        <div className="flex items-center justify-between gap-4">
          <span className="text-xs tracking-wide text-muted-foreground uppercase">
            Total Buy
          </span>
          <span className="text-sm font-medium tabular-nums">
            {unrated ? "—" : formatMoney(totals.buy, currency)}
          </span>
        </div>

        <div className="flex items-center justify-between gap-4">
          <span className="inline-flex items-center gap-1 text-xs tracking-wide text-muted-foreground uppercase">
            Markup
            <Tooltip>
              <TooltipTrigger
                render={
                  <Button
                    type="button"
                    size="icon-xs"
                    variant="ghost"
                    className="text-muted-foreground hover:text-foreground"
                    aria-label="Markup help"
                  />
                }
              >
                <InfoIcon className="size-3.5" weight="fill" />
              </TooltipTrigger>
              <TooltipContent side="top">
                Pick a customer for auto margin
              </TooltipContent>
            </Tooltip>
          </span>
          <div className="flex items-center gap-1">
            <ButtonGroup aria-label="Markup mode">
              <Button
                type="button"
                size="sm"
                variant={markupMode === "amount" ? "default" : "outline"}
                disabled={disabled}
                aria-pressed={markupMode === "amount"}
                className="h-8 px-2.5 text-xs"
                onClick={() => onMarkupMode("amount")}
              >
                $
              </Button>
              <Button
                type="button"
                size="sm"
                variant={markupMode === "percent" ? "default" : "outline"}
                disabled={disabled}
                aria-pressed={markupMode === "percent"}
                className="h-8 px-2.5 text-xs"
                onClick={() => onMarkupMode("percent")}
              >
                %
              </Button>
            </ButtonGroup>
            <Input
              value={markupDisplay}
              disabled={disabled || unrated}
              inputMode="decimal"
              placeholder="0.00"
              aria-label="Markup"
              className={cn(QUIET_CONTROL, "w-28 px-2 text-right tabular-nums")}
              {...quietFieldEvents}
              onChange={(event) => onMarkupInput(event.target.value)}
            />
          </div>
        </div>

        <div className="flex items-center justify-between gap-4 border-t pt-2">
          <span className="text-xs tracking-wide text-muted-foreground uppercase">
            Total Sell
          </span>
          <span
            className="text-base font-semibold tabular-nums"
            aria-label="Total sell"
          >
            {unrated ? "—" : formatMoney(totalSell, currency)}
          </span>
        </div>
      </div>
    </div>
  )
}
