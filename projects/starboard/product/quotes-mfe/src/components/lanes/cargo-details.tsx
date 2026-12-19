import { PlusIcon } from "@phosphor-icons/react"
import { Button } from "@workspace/ui/components/button"

import { CargoItemEditor } from "@/components/lanes/cargo-item-editor"
import { createEmptyCargoItem } from "@/lib/freight/cargo"
import type { LaneDraftValues } from "@/lib/quote-form-schema"

type CargoLoadDetailsProps = {
  lane: LaneDraftValues
  description: string
  disabled?: boolean
  onChange: (lane: LaneDraftValues) => void
}

function CargoLoadDetails({
  lane,
  description,
  disabled = false,
  onChange,
}: CargoLoadDetailsProps) {
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-base font-medium text-balance">Cargo details</h3>
          <p className="text-xs text-muted-foreground">{description}</p>
        </div>
        <Button
          type="button"
          size="sm"
          variant="ghost"
          disabled={disabled}
          className="text-primary"
          onClick={() =>
            onChange({
              ...lane,
              cargos: [...lane.cargos, createEmptyCargoItem()],
            })
          }
        >
          <PlusIcon className="size-3.5" />
          Add item
        </Button>
      </div>

      <div className="flex flex-col gap-3">
        {lane.cargos.map((item, index) => (
          <CargoItemEditor
            key={item.id}
            item={item}
            index={index}
            disabled={disabled}
            canDelete={lane.cargos.length > 1}
            onChange={(next) =>
              onChange({
                ...lane,
                cargos: lane.cargos.map((cargo) =>
                  cargo.id === item.id ? next : cargo
                ),
              })
            }
            onDuplicate={() =>
              onChange({
                ...lane,
                cargos: [
                  ...lane.cargos.slice(0, index + 1),
                  { ...item, id: crypto.randomUUID() },
                  ...lane.cargos.slice(index + 1),
                ],
              })
            }
            onDelete={() =>
              onChange({
                ...lane,
                cargos: lane.cargos.filter((cargo) => cargo.id !== item.id),
              })
            }
          />
        ))}
      </div>
    </div>
  )
}

type CargoVariantProps = {
  lane: LaneDraftValues
  disabled?: boolean
  onChange: (lane: LaneDraftValues) => void
}

export function LclCargoDetails(props: CargoVariantProps) {
  return (
    <CargoLoadDetails
      {...props}
      description="Package lines and totals for this LCL lane."
    />
  )
}

export function AirCargoDetails(props: CargoVariantProps) {
  return (
    <CargoLoadDetails
      {...props}
      description="Package lines and chargeable weight for this air lane."
    />
  )
}

export function TruckingCargoDetails(props: CargoVariantProps) {
  return (
    <CargoLoadDetails
      {...props}
      description="Package lines for this trucking lane (same cargo form as LCL)."
    />
  )
}
