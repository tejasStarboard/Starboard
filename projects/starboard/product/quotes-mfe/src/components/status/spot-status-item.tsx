import {
  ArrowsClockwiseIcon,
  BoatIcon,
  XCircleIcon,
} from "@phosphor-icons/react"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@workspace/ui/components/popover"
import { useState } from "react"

import { InstallSpotRatesDialog } from "@/components/rates/manage-spots-link"
import { SpotStatusPanel } from "@/components/status/spot-status-panel"
import { useSpotSearch } from "@/hooks/use-spot-rates"
import { spotRatesError, spotRatesSummary } from "@/lib/spot-rate-state"
import { runFor } from "@/lib/spot-search-store"

const ITEM =
  "flex h-full items-center gap-1.5 px-1.5 hover:bg-muted hover:text-foreground focus-visible:ring-1 focus-visible:ring-ring/50 focus-visible:outline-none aria-expanded:bg-muted aria-expanded:text-foreground"

/** Spot rates in the shell's bottom bar, while a quote is on screen. */
export function SpotStatusItem() {
  const snapshot = useSpotSearch()
  const [open, setOpen] = useState(false)
  const [installOpen, setInstallOpen] = useState(false)
  const { page, on } = snapshot
  if (!page) return null

  const run = runFor(snapshot, page.quoteId, page.laneKey)
  const summary = run ? spotRatesSummary(run.state) : null
  const error = run ? spotRatesError(run.state) : null
  const searching = run?.state.status === "searching"

  return (
    <div className="flex h-full items-center self-stretch">
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger render={<button type="button" className={ITEM} />}>
          <BoatIcon className="size-3" />
          <span>Spot rates</span>
          <span className="text-foreground tabular-nums" aria-live="polite">
            {error ? (
              <XCircleIcon
                className="size-3 text-destructive"
                role="img"
                aria-label={error}
              />
            ) : (
              summary
            )}
          </span>
        </PopoverTrigger>
        <PopoverContent side="top" align="start" className="w-80 gap-3 p-3">
          <SpotStatusPanel
            run={run}
            page={page}
            pageOn={on.has(page.quoteId)}
            onClose={() => setOpen(false)}
            onMissing={() => {
              setOpen(false)
              setInstallOpen(true)
            }}
          />
        </PopoverContent>
      </Popover>
      <button
        type="button"
        className={ITEM}
        aria-label="Search spot rates"
        title="Search spot rates"
        onClick={() => {
          page.setOn(true)
          // The popup says why nothing could be searched.
          if (page.blocked) setOpen(true)
        }}
      >
        <ArrowsClockwiseIcon
          className={
            searching
              ? "size-3 animate-spin motion-reduce:animate-none"
              : "size-3"
          }
        />
      </button>
      <InstallSpotRatesDialog
        open={installOpen}
        onOpenChange={setInstallOpen}
      />
    </div>
  )
}
