import { TruckIcon } from "@phosphor-icons/react"
import { Label } from "@workspace/ui/components/label"

import { AddressCombobox } from "@/components/lanes/address-combobox"
import { LaneField } from "@/components/lanes/lane-field"
import type { LaneDraftForm } from "@/components/lanes/lane-form"
import type { LaneDraftValues } from "@/lib/quote-form-schema"

export function TruckingRouteFields({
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
    <div className="grid items-end gap-3 md:grid-cols-[1fr_auto_1fr]">
      <div className="flex flex-col gap-1.5">
        <Label>Pickup address</Label>
        <LaneField form={form}>
          <AddressCombobox
            value={lane.origin}
            aria-label="Pickup address"
            placeholder="Enter address, city, or zipcode"
            disabled={disabled}
            onValueChange={(_address, display) =>
              onChange({ ...lane, origin: display })
            }
          />
        </LaneField>
      </div>
      <div className="hidden h-9 items-center justify-center text-muted-foreground md:flex">
        <TruckIcon className="size-4" aria-hidden />
      </div>
      <div className="flex flex-col gap-1.5">
        <Label>Delivery address</Label>
        <LaneField form={form}>
          <AddressCombobox
            value={lane.destination}
            aria-label="Delivery address"
            placeholder="Enter address, city, or zipcode"
            disabled={disabled}
            onValueChange={(_address, display) =>
              onChange({ ...lane, destination: display })
            }
          />
        </LaneField>
      </div>
    </div>
  )
}
