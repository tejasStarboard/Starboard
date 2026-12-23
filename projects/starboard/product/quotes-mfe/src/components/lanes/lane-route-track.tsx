import { XIcon } from "@phosphor-icons/react"
import { Button } from "@workspace/ui/components/button"

import { AddressCombobox } from "@/components/lanes/address-combobox"
import { LaneField } from "@/components/lanes/lane-field"
import type { LaneDraftForm } from "@/components/lanes/lane-form"
import { LocationCombobox } from "@/components/lanes/location-combobox"
import { laneRouteKind } from "@/lib/freight/lanes"
import {
  laneRouteStops,
  type LaneRouteStop,
} from "@/lib/freight/lane-route-stops"
import type { LaneDraftValues } from "@/lib/quote-form-schema"

function stopPlaceholder(
  stop: LaneRouteStop,
  kind: ReturnType<typeof laneRouteKind>
) {
  if (kind === "trucking") return "Address, city, or zip"
  if (kind === "air") return "Airport"
  if (stop.end) return "Port or place"
  return "Via port or place"
}

function RouteStopEditor({
  stop,
  lane,
  disabled,
  onChange,
}: {
  stop: LaneRouteStop
  lane: LaneDraftValues
  disabled: boolean
  onChange: (lane: LaneDraftValues) => void
}) {
  const kind = laneRouteKind(lane.primaryServiceType)
  const placeholder = stopPlaceholder(stop, kind)

  function setValue(value: string) {
    if (stop.key === "origin") onChange({ ...lane, origin: value })
    else if (stop.key === "origin-via") onChange({ ...lane, originVia: value })
    else if (stop.key === "destination-via") {
      onChange({ ...lane, destinationVia: value })
    } else onChange({ ...lane, destination: value })
  }

  return (
    <div className="flex w-full max-w-52 min-w-52 flex-col items-center gap-0.5">
      {kind === "trucking" ? (
        <AddressCombobox
          quiet
          align="center"
          value={stop.value}
          aria-label={stop.role}
          placeholder={placeholder}
          disabled={disabled}
          className="w-full"
          onValueChange={(_address, display) => setValue(display)}
        />
      ) : (
        <LocationCombobox
          quiet
          align="center"
          value={stop.value}
          aria-label={stop.role}
          placeholder={placeholder}
          disabled={disabled}
          className="w-full"
          onValueChange={setValue}
        />
      )}
      <span className="text-xs text-muted-foreground">{stop.role}</span>
    </div>
  )
}

export function LaneRouteTrack({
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
  const kind = laneRouteKind(lane.primaryServiceType)
  const stops = laneRouteStops(lane)
  const inset = `${50 / stops.length}%`
  const viaVisible = kind === "ocean"

  function clearVia(key: string) {
    if (key === "origin-via") {
      onChange({ ...lane, originVia: "" })
      return
    }
    onChange({ ...lane, destinationVia: "" })
  }

  return (
    <LaneField form={form}>
      <div className="min-w-0 overflow-x-auto">
        <ol
          aria-label="Route"
          className="relative grid py-1"
          style={{
            gridTemplateColumns: `repeat(${stops.length}, minmax(13rem, 1fr))`,
            minWidth: `${stops.length * 13}rem`,
          }}
        >
          <span
            aria-hidden
            className={
              viaVisible
                ? "absolute top-[46px] h-px bg-border"
                : "absolute top-[6px] h-px bg-border"
            }
            style={{ left: inset, right: inset }}
          />
          {stops.map((stop) => (
            <li
              key={stop.key}
              className="relative flex min-w-52 flex-col items-center gap-3 px-2 text-center"
            >
              {viaVisible ? (
                <span className="flex h-6 items-center justify-center">
                  {!stop.end && stop.value ? (
                    <Button
                      type="button"
                      size="icon-xs"
                      variant="ghost"
                      disabled={disabled}
                      aria-label={`Clear ${stop.role.toLowerCase()}`}
                      className="text-muted-foreground"
                      onClick={() => clearVia(stop.key)}
                    >
                      <XIcon className="size-3.5" />
                    </Button>
                  ) : null}
                </span>
              ) : null}
              <span
                aria-hidden
                className={
                  stop.value
                    ? stop.end
                      ? "relative z-10 size-3 rounded-full bg-foreground/70"
                      : "relative z-10 size-3 rounded-full bg-muted-foreground/45"
                    : "relative z-10 size-3 rounded-full border border-muted-foreground/40 bg-background"
                }
              />
              <RouteStopEditor
                stop={stop}
                lane={lane}
                disabled={disabled}
                onChange={onChange}
              />
            </li>
          ))}
        </ol>
      </div>
    </LaneField>
  )
}
