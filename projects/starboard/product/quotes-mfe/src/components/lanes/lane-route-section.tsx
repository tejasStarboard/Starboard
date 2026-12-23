import { LANE_MODE_OPTIONS, type QuoteListMode } from "@workspace/quotes"
import { Button } from "@workspace/ui/components/button"
import {
  ButtonGroup,
  ButtonGroupSeparator,
} from "@workspace/ui/components/button-group"
import { Fragment } from "react"

import type { LaneDraftForm } from "@/components/lanes/lane-form"
import { LaneRouteTrack } from "@/components/lanes/lane-route-track"
import { laneAfterModeChange } from "@/lib/freight/lanes"
import type { LaneDraftValues } from "@/lib/quote-form-schema"

export function LaneRouteSection({
  lane,
  form,
  disabled = false,
  onChange,
}: {
  lane: LaneDraftValues
  form?: LaneDraftForm
  disabled?: boolean
  onChange: (lane: LaneDraftValues) => void
}) {
  function setMode(value: QuoteListMode) {
    if (value === lane.primaryServiceType) return
    onChange(laneAfterModeChange(lane, value))
  }

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-medium text-balance">Route</h3>
          <p className="text-xs text-muted-foreground">
            Plan lane mode, route, and load
          </p>
        </div>
        <ButtonGroup aria-label="Lane mode">
          {LANE_MODE_OPTIONS.map((option, index) => {
            const selected = lane.primaryServiceType === option.value
            return (
              <Fragment key={option.value}>
                {index > 0 ? <ButtonGroupSeparator /> : null}
                <Button
                  type="button"
                  size="sm"
                  variant={selected ? "default" : "outline"}
                  disabled={disabled}
                  aria-pressed={selected}
                  className="h-7 px-2.5 text-xs"
                  onClick={() => setMode(option.value)}
                >
                  {option.label}
                </Button>
              </Fragment>
            )
          })}
        </ButtonGroup>
      </div>

      <LaneRouteTrack
        key={lane.key}
        lane={lane}
        form={form}
        disabled={disabled}
        onChange={onChange}
      />
    </>
  )
}
