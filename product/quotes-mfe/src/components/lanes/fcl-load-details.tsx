import { MinusIcon, PlusIcon, TrashIcon } from "@phosphor-icons/react"
import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"
import { Label } from "@workspace/ui/components/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select"
import { useMemo } from "react"

import {
  FCL_CONTAINER_TYPES,
  type LaneDraftValues,
} from "@/lib/quote-form-schema"

type FclLoadDetailsProps = {
  lane: LaneDraftValues
  disabled?: boolean
  onChange: (lane: LaneDraftValues) => void
}

function containerTypeLabel(type: string): string {
  if (type === "20REEF") return "20RF"
  if (type === "40REEF") return "40RF"
  return type
}

export function FclLoadDetails({
  lane,
  disabled = false,
  onChange,
}: FclLoadDetailsProps) {
  const selectedTypes = useMemo(
    () => new Set(lane.containers.map((container) => container.containerType)),
    [lane.containers]
  )

  const availableTypes = useMemo(
    () => FCL_CONTAINER_TYPES.filter((type) => !selectedTypes.has(type)),
    [selectedTypes]
  )

  const addOptions = useMemo(
    () =>
      availableTypes.map((type) => ({
        value: type,
        label: containerTypeLabel(type),
      })),
    [availableTypes]
  )

  function addType(containerType: string) {
    if (!containerType || selectedTypes.has(containerType)) return
    onChange({
      ...lane,
      containers: [...lane.containers, { containerType, qty: 1, weightKg: "" }],
    })
  }

  function removeType(containerType: string) {
    if (lane.containers.length <= 1) return
    onChange({
      ...lane,
      containers: lane.containers.filter(
        (container) => container.containerType !== containerType
      ),
    })
  }

  function updateQty(containerType: string, delta: number) {
    const next = lane.containers
      .map((container) => {
        if (container.containerType !== containerType) return container
        return { ...container, qty: container.qty + delta }
      })
      .filter((container) => container.qty > 0)
    if (next.length === 0) return
    onChange({ ...lane, containers: next })
  }

  function updateWeight(containerType: string, weightKg: string) {
    onChange({
      ...lane,
      containers: lane.containers.map((container) =>
        container.containerType === containerType
          ? { ...container, weightKg }
          : container
      ),
    })
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-base font-medium text-balance">Load details</h3>
          <p className="text-xs text-muted-foreground">
            Add container types and set quantities for this FCL lane.
          </p>
        </div>
        <Select
          items={addOptions}
          value={null}
          disabled={disabled || availableTypes.length === 0}
          onValueChange={(value) => {
            if (value == null) return
            addType(value)
          }}
        >
          <SelectTrigger
            size="sm"
            className="w-44 shadow-none"
            aria-label="Add container type"
          >
            <SelectValue placeholder="Add container type" />
          </SelectTrigger>
          <SelectContent align="end" alignItemWithTrigger={false}>
            {addOptions.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {lane.containers.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          No container types yet. Add one from the dropdown.
        </p>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {lane.containers.map((container) => (
            <div
              key={container.containerType}
              className="flex flex-col gap-2 border p-3"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-medium">
                  {containerTypeLabel(container.containerType)}
                </span>
                <div className="flex items-center gap-1">
                  <Button
                    type="button"
                    size="icon-xs"
                    variant="outline"
                    disabled={disabled}
                    aria-label={`Decrease ${containerTypeLabel(container.containerType)}`}
                    onClick={() => updateQty(container.containerType, -1)}
                  >
                    <MinusIcon className="size-3.5" />
                  </Button>
                  <span className="w-6 text-center text-sm tabular-nums">
                    {container.qty}
                  </span>
                  <Button
                    type="button"
                    size="icon-xs"
                    variant="outline"
                    disabled={disabled}
                    aria-label={`Increase ${containerTypeLabel(container.containerType)}`}
                    onClick={() => updateQty(container.containerType, 1)}
                  >
                    <PlusIcon className="size-3.5" />
                  </Button>
                  <Button
                    type="button"
                    size="icon-xs"
                    variant="ghost"
                    disabled={disabled || lane.containers.length <= 1}
                    aria-label={`Remove ${containerTypeLabel(container.containerType)}`}
                    className="text-muted-foreground"
                    onClick={() => removeType(container.containerType)}
                  >
                    <TrashIcon className="size-3.5" />
                  </Button>
                </div>
              </div>
              <div className="flex flex-col gap-1">
                <Label
                  htmlFor={`weight-${container.containerType}`}
                  className="text-xs text-muted-foreground"
                >
                  Weight (kg)
                </Label>
                <Input
                  id={`weight-${container.containerType}`}
                  value={container.weightKg}
                  disabled={disabled}
                  inputMode="decimal"
                  onChange={(event) =>
                    updateWeight(container.containerType, event.target.value)
                  }
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
