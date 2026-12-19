import { PlusIcon, XIcon } from "@phosphor-icons/react"
import { Button } from "@workspace/ui/components/button"
import { Label } from "@workspace/ui/components/label"
import { useState } from "react"

import { LaneField } from "@/components/lanes/lane-field"
import type { LaneDraftForm } from "@/components/lanes/lane-form"
import { LocationCombobox } from "@/components/lanes/location-combobox"
import type { LaneDraftValues } from "@/lib/quote-form-schema"

export function OceanRouteFields({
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
  const [showOriginVia, setShowOriginVia] = useState(() =>
    Boolean(lane.originVia.trim())
  )
  const [showDestinationVia, setShowDestinationVia] = useState(() =>
    Boolean(lane.destinationVia.trim())
  )

  return (
    <>
      <div className="grid gap-3 md:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <Label>Origin</Label>
          <LaneField form={form}>
            <LocationCombobox
              value={lane.origin}
              aria-label="Origin"
              placeholder="Port or place"
              disabled={disabled}
              onValueChange={(origin) => onChange({ ...lane, origin })}
            />
          </LaneField>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label>Destination</Label>
          <LaneField form={form}>
            <LocationCombobox
              value={lane.destination}
              aria-label="Destination"
              placeholder="Port or place"
              disabled={disabled}
              onValueChange={(destination) =>
                onChange({ ...lane, destination })
              }
            />
          </LaneField>
        </div>
      </div>

      {showOriginVia || showDestinationVia ? (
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
                onValueChange={(originVia) => onChange({ ...lane, originVia })}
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

      {!showOriginVia || !showDestinationVia ? (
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
    </>
  )
}
