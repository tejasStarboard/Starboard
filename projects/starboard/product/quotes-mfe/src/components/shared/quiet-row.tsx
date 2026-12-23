import { InfoIcon } from "@phosphor-icons/react"
import { Button } from "@workspace/ui/components/button"
import { Label } from "@workspace/ui/components/label"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@workspace/ui/components/tooltip"
import { QUIET_FIELD, quietFieldEvents } from "@workspace/ui/lib/quiet-field"
import { cn } from "@workspace/ui/lib/utils"

/** A field with its name on the left and its value on the right. */
export function QuietRow({
  label,
  htmlFor,
  infoTooltip,
  children,
}: {
  label: string
  htmlFor?: string
  infoTooltip?: string
  children: React.ReactNode
}) {
  return (
    <div className="grid min-h-7 grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)] items-center gap-2">
      <div className="flex min-w-0 items-center gap-1">
        <Label
          htmlFor={htmlFor}
          className="shrink-0 text-xs font-normal text-muted-foreground"
        >
          {label}
        </Label>
        {infoTooltip ? (
          <Tooltip>
            <TooltipTrigger
              render={
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-xs"
                  className="size-4 shrink-0 text-muted-foreground hover:text-foreground"
                  aria-label={`${label} info`}
                />
              }
            >
              <InfoIcon className="size-3.5" weight="fill" />
            </TooltipTrigger>
            <TooltipContent side="top">{infoTooltip}</TooltipContent>
          </Tooltip>
        ) : null}
      </div>
      <div
        className={cn(
          "flex min-w-0 items-center justify-end gap-1",
          QUIET_FIELD
        )}
        {...quietFieldEvents}
      >
        {children}
      </div>
    </div>
  )
}
