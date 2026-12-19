import { Label } from "@workspace/ui/components/label"

import { LaneField } from "@/components/lanes/lane-field"
import type { LaneDraftForm } from "@/components/lanes/lane-form"
import { LocationCombobox } from "@/components/lanes/location-combobox"
import type { LaneDraftValues } from "@/lib/quote-form-schema"

export function AirRouteFields({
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
  return (
    <div className="grid gap-3 md:grid-cols-2">
      <div className="flex flex-col gap-1.5">
        <Label>From</Label>
        <LaneField form={form}>
          <LocationCombobox
            value={lane.origin}
            aria-label="From"
            placeholder="Airport"
            disabled={disabled}
            onValueChange={(origin) => onChange({ ...lane, origin })}
          />
        </LaneField>
      </div>
      <div className="flex flex-col gap-1.5">
        <Label>To</Label>
        <LaneField form={form}>
          <LocationCombobox
            value={lane.destination}
            aria-label="To"
            placeholder="Airport"
            disabled={disabled}
            onValueChange={(destination) => onChange({ ...lane, destination })}
          />
        </LaneField>
      </div>
    </div>
  )
}
