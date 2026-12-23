import { Separator } from "@workspace/ui/components/separator"
import { Switch } from "@workspace/ui/components/switch"

import { ManageSpotsLink } from "@/components/rates/manage-spots-link"
import { SpotErrorText } from "@/components/rates/spot-error-text"
import { useQuoteSyncSetting } from "@/hooks/use-quote-sync"
import { spotRatesError } from "@/lib/spot-rate-state"
import { type SpotQuotePage, type SpotSearchRun } from "@/lib/spot-search-store"

/** What the status bar item opens: the switch, the search and the extension. */
export function SpotStatusPanel({
  run,
  page,
  pageOn,
  onClose,
  onMissing,
}: {
  run: SpotSearchRun | null
  page: SpotQuotePage
  pageOn: boolean
  onClose: () => void
  onMissing: () => void
}) {
  const error = run ? spotRatesError(run.state) : null
  const [syncOn, setSyncOn] = useQuoteSyncSetting()

  return (
    <>
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-0.5">
          <span>Spot rates on this quote</span>
          {pageOn && page.blocked ? (
            <span className="text-muted-foreground">{page.blocked}</span>
          ) : null}
        </div>
        <Switch
          checked={pageOn}
          onCheckedChange={page.setOn}
          aria-label="Spot rates on this quote"
        />
      </div>
      {run ? (
        <>
          <Separator />
          <div className="flex min-w-0 flex-col gap-0.5">
            <span className="truncate font-medium">
              {[run.lane.origin, run.lane.destination].join(" → ")}
            </span>
            {error ? (
              <p className="text-muted-foreground" role="status">
                <SpotErrorText error={error} />
              </p>
            ) : null}
          </div>
        </>
      ) : null}
      <Separator />
      <div className="flex items-center justify-between gap-3">
        <span>Sync quote to extension</span>
        <Switch
          checked={syncOn}
          onCheckedChange={setSyncOn}
          aria-label="Sync quote to extension"
        />
      </div>
      <div className="flex items-center justify-between gap-3">
        <span>Spot Rates extension</span>
        <ManageSpotsLink onOpened={onClose} onMissing={onMissing} />
      </div>
    </>
  )
}
