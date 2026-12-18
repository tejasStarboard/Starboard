import { PlusIcon, XIcon } from "@phosphor-icons/react"
import type { QuoteListMode } from "@workspace/quotes"
import { Button } from "@workspace/ui/components/button"
import {
  ButtonGroup,
  ButtonGroupSeparator,
} from "@workspace/ui/components/button-group"
import { Label } from "@workspace/ui/components/label"
import { Fragment, useState } from "react"

import { CargoDetails } from "@/components/lanes/cargo-details"
import { FclLoadDetails } from "@/components/lanes/fcl-load-details"
import { LocationCombobox } from "@/components/lanes/location-combobox"
import { createEmptyLane, type LaneDraftValues } from "@/lib/quote-form-schema"

type LanePanelProps = {
  lane: LaneDraftValues
  disabled?: boolean
  onChange: (lane: LaneDraftValues) => void
}

const MODE_OPTIONS: Array<{ value: QuoteListMode; label: string }> = [
  { value: "fcl", label: "FCL" },
  { value: "lcl", label: "LCL" },
  { value: "air", label: "Air" },
]

export function LanePanel({
  lane,
  disabled = false,
  onChange,
}: LanePanelProps) {
  const isAir = lane.primaryServiceType === "air"
  const supportsVia = !isAir

  const [showOriginVia, setShowOriginVia] = useState(() =>
    Boolean(lane.originVia.trim())
  )
  const [showDestinationVia, setShowDestinationVia] = useState(() =>
    Boolean(lane.destinationVia.trim())
  )

  function setMode(value: QuoteListMode) {
    if (value === lane.primaryServiceType) return
    const blank = createEmptyLane(value)
    const next: LaneDraftValues = {
      ...lane,
      primaryServiceType: value,
      containers: blank.containers,
      cargos: blank.cargos,
      originVia: value === "air" ? "" : lane.originVia,
      destinationVia: value === "air" ? "" : lane.destinationVia,
    }
    if (value === "air") {
      setShowOriginVia(false)
      setShowDestinationVia(false)
    }
    onChange(next)
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-4 border p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-medium">Route</h3>
            <p className="text-xs text-muted-foreground">
              Plan lane mode, route, and load
            </p>
          </div>
          <ButtonGroup aria-label="Lane mode">
            {MODE_OPTIONS.map((option, index) => {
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

        <div className="grid gap-3 md:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <Label>{isAir ? "From" : "Origin"}</Label>
            <LocationCombobox
              value={lane.origin}
              aria-label={isAir ? "From" : "Origin"}
              placeholder={isAir ? "Airport" : "Port or place"}
              disabled={disabled}
              onValueChange={(origin) => onChange({ ...lane, origin })}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label>{isAir ? "To" : "Destination"}</Label>
            <LocationCombobox
              value={lane.destination}
              aria-label={isAir ? "To" : "Destination"}
              placeholder={isAir ? "Airport" : "Port or place"}
              disabled={disabled}
              onValueChange={(destination) =>
                onChange({ ...lane, destination })
              }
            />
          </div>
        </div>

        {supportsVia && (showOriginVia || showDestinationVia) ? (
          <div className="grid gap-3 md:grid-cols-2">
            {showOriginVia ? (
              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between gap-2">
                  <Label>Origin via</Label>
                  <Button
                    type="button"
                    size="icon-xs"
                    variant="ghost"
                    disabled={disabled}
                    aria-label="Remove origin via"
                    className="text-muted-foreground"
                    onClick={() => {
                      setShowOriginVia(false)
                      onChange({ ...lane, originVia: "" })
                    }}
                  >
                    <XIcon className="size-3.5" />
                  </Button>
                </div>
                <LocationCombobox
                  value={lane.originVia}
                  aria-label="Origin via"
                  placeholder="Via port or place"
                  disabled={disabled}
                  onValueChange={(originVia) =>
                    onChange({ ...lane, originVia })
                  }
                />
              </div>
            ) : (
              <div />
            )}
            {showDestinationVia ? (
              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between gap-2">
                  <Label>Destination via</Label>
                  <Button
                    type="button"
                    size="icon-xs"
                    variant="ghost"
                    disabled={disabled}
                    aria-label="Remove destination via"
                    className="text-muted-foreground"
                    onClick={() => {
                      setShowDestinationVia(false)
                      onChange({ ...lane, destinationVia: "" })
                    }}
                  >
                    <XIcon className="size-3.5" />
                  </Button>
                </div>
                <LocationCombobox
                  value={lane.destinationVia}
                  aria-label="Destination via"
                  placeholder="Via port or place"
                  disabled={disabled}
                  onValueChange={(destinationVia) =>
                    onChange({ ...lane, destinationVia })
                  }
                />
              </div>
            ) : (
              <div />
            )}
          </div>
        ) : null}

        {supportsVia && (!showOriginVia || !showDestinationVia) ? (
          <div className="flex flex-wrap gap-2">
            {!showOriginVia ? (
              <Button
                type="button"
                size="sm"
                variant="ghost"
                disabled={disabled}
                className="h-8 gap-1.5 px-0 text-muted-foreground hover:bg-transparent"
                onClick={() => setShowOriginVia(true)}
              >
                <PlusIcon className="size-3.5" />
                Add origin via
              </Button>
            ) : null}
            {!showDestinationVia ? (
              <Button
                type="button"
                size="sm"
                variant="ghost"
                disabled={disabled}
                className="h-8 gap-1.5 px-0 text-muted-foreground hover:bg-transparent"
                onClick={() => setShowDestinationVia(true)}
              >
                <PlusIcon className="size-3.5" />
                Add destination via
              </Button>
            ) : null}
          </div>
        ) : null}

        <div className="border-t pt-4">
          {lane.primaryServiceType === "fcl" ? (
            <FclLoadDetails
              lane={lane}
              disabled={disabled}
              onChange={onChange}
            />
          ) : (
            <CargoDetails lane={lane} disabled={disabled} onChange={onChange} />
          )}
        </div>
      </div>
    </div>
  )
}
