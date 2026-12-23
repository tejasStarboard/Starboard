import {
  ClockCounterClockwiseIcon,
  FilePdfIcon,
  TrayIcon,
} from "@phosphor-icons/react"
import { Link } from "@tanstack/react-router"
import { Button } from "@workspace/ui/components/button"
import { Switch } from "@workspace/ui/components/switch"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@workspace/ui/components/tooltip"
import type { ReactElement } from "react"

export function QuoteTopBarActions({
  quoteId,
  spotSwitch,
  detailsOpen,
  onOpenDetails,
}: {
  quoteId: string
  /** Only where there is no status bar to hold it. */
  spotSwitch?: { on: boolean; onChange: (on: boolean) => void }
  detailsOpen: boolean
  /** Only on narrow screens, where the details panel is not docked. */
  onOpenDetails?: () => void
}) {
  return (
    <>
      {spotSwitch ? (
        // The padding keeps the switch's wide hit area off the next button.
        <WithTooltip
          label="Spot rates"
          trigger={<span className="flex px-2" />}
        >
          <Switch
            checked={spotSwitch.on}
            onCheckedChange={spotSwitch.onChange}
            aria-label="Spot rates"
          />
        </WithTooltip>
      ) : null}
      <WithTooltip
        label="PDF preview"
        trigger={
          <Button
            type="button"
            size="icon-sm"
            variant="ghost"
            aria-label="PDF preview"
            nativeButton={false}
            render={
              <Link
                to="/$quoteId/preview"
                params={{ quoteId }}
                target="_blank"
                rel="noopener noreferrer"
              />
            }
          />
        }
      >
        <FilePdfIcon className="size-4" />
      </WithTooltip>
      <WithTooltip
        label="Quote history"
        trigger={
          <Button
            type="button"
            size="icon-sm"
            variant="ghost"
            aria-label="Quote history"
            nativeButton={false}
            render={<Link to="/$quoteId/history" params={{ quoteId }} />}
          />
        }
      >
        <ClockCounterClockwiseIcon className="size-4" />
      </WithTooltip>
      {onOpenDetails ? (
        <WithTooltip
          label="Details"
          trigger={
            <Button
              type="button"
              size="icon-sm"
              variant="ghost"
              aria-label="Open details"
              aria-expanded={detailsOpen}
              onClick={onOpenDetails}
            />
          }
        >
          <TrayIcon className="size-4" />
        </WithTooltip>
      ) : null}
    </>
  )
}

function WithTooltip({
  label,
  trigger,
  children,
}: {
  label: string
  trigger: ReactElement
  children: ReactElement
}) {
  return (
    <Tooltip>
      <TooltipTrigger render={trigger}>{children}</TooltipTrigger>
      <TooltipContent side="bottom">{label}</TooltipContent>
    </Tooltip>
  )
}
