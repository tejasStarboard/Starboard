import { MinusIcon, PlusIcon, TrashIcon } from "@phosphor-icons/react"
import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"
import {
  Item,
  ItemActions,
  ItemContent,
  ItemGroup,
  ItemTitle,
} from "@workspace/ui/components/item"
import { Label } from "@workspace/ui/components/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select"
import { QUIET_CONTROL } from "@workspace/ui/lib/quiet-field"
import { useMemo } from "react"

import {
  containerTypeLabel,
  defaultContainerLoad,
  FCL_CONTAINER_TYPES,
  type ContainerLoad,
  type FclContainerType,
} from "@/quote/containers"

type ContainerLoadFieldsProps = {
  containers: ContainerLoad[]
  onChange: (containers: ContainerLoad[]) => void
}

export function ContainerLoadFields({
  containers,
  onChange,
}: ContainerLoadFieldsProps) {
  const selectedTypes = useMemo(
    () => new Set(containers.map((container) => container.containerType)),
    [containers]
  )

  const addOptions = useMemo(
    () =>
      FCL_CONTAINER_TYPES.filter((type) => !selectedTypes.has(type)).map(
        (type) => ({
          value: type,
          label: containerTypeLabel(type),
        })
      ),
    [selectedTypes]
  )

  function addType(containerType: string) {
    if (
      !isFclContainerType(containerType) ||
      selectedTypes.has(containerType)
    ) {
      return
    }
    onChange([...containers, defaultContainerLoad(containerType)])
  }

  function removeType(containerType: string) {
    if (containers.length <= 1) return
    onChange(
      containers.filter(
        (container) => container.containerType !== containerType
      )
    )
  }

  function updateQty(containerType: string, delta: number) {
    const next = containers
      .map((container) => {
        if (container.containerType !== containerType) return container
        return { ...container, qty: container.qty + delta }
      })
      .filter((container) => container.qty > 0)
    if (next.length === 0) return
    onChange(next)
  }

  function updateWeight(containerType: string, weightKg: number) {
    onChange(
      containers.map((container) =>
        container.containerType === containerType
          ? { ...container, weightKg }
          : container
      )
    )
  }

  return (
    <div className="flex flex-col gap-0.5">
      <div className="flex items-center justify-between gap-2">
        <Label>Containers</Label>
        <Select
          items={addOptions}
          value={null}
          disabled={addOptions.length === 0}
          onValueChange={(value) => {
            if (value == null) return
            addType(value)
          }}
        >
          <SelectTrigger
            size="sm"
            className={`${QUIET_CONTROL} px-2 text-muted-foreground`}
            aria-label="Add equipment type"
          >
            <SelectValue placeholder="Add equipment" />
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

      <ItemGroup className="gap-0.5">
        {containers.map((container) => {
          const label = containerTypeLabel(container.containerType)
          return (
            <Item
              key={container.containerType}
              size="xs"
              className="min-h-7 px-0 py-0"
            >
              <ItemTitle className="w-12 shrink-0">{label}</ItemTitle>
              <ItemContent className="min-w-0 flex-row items-center gap-1">
                <Input
                  type="number"
                  min={1}
                  step={1}
                  inputMode="numeric"
                  className={`${QUIET_CONTROL} w-16 [appearance:textfield] px-2 text-right tabular-nums [&::-webkit-inner-spin-button]:appearance-none`}
                  aria-label={`${label} weight in kg`}
                  value={
                    Number.isFinite(container.weightKg)
                      ? container.weightKg
                      : ""
                  }
                  onChange={(event) => {
                    const next = event.target.value
                    updateWeight(
                      container.containerType,
                      next === "" ? Number.NaN : Number(next)
                    )
                  }}
                />
                <span className="text-xs text-muted-foreground">kg</span>
              </ItemContent>
              <ItemActions>
                <Button
                  type="button"
                  size="icon-xs"
                  variant="ghost"
                  aria-label={`Decrease ${label}`}
                  onClick={() => updateQty(container.containerType, -1)}
                >
                  <MinusIcon className="size-3.5" />
                </Button>
                <span className="w-5 text-center text-xs tabular-nums">
                  {container.qty}
                </span>
                <Button
                  type="button"
                  size="icon-xs"
                  variant="ghost"
                  aria-label={`Increase ${label}`}
                  onClick={() => updateQty(container.containerType, 1)}
                >
                  <PlusIcon className="size-3.5" />
                </Button>
                <Button
                  type="button"
                  size="icon-xs"
                  variant="ghost"
                  disabled={containers.length <= 1}
                  aria-label={`Remove ${label}`}
                  className="text-muted-foreground disabled:invisible"
                  onClick={() => removeType(container.containerType)}
                >
                  <TrashIcon className="size-3.5" />
                </Button>
              </ItemActions>
            </Item>
          )
        })}
      </ItemGroup>
    </div>
  )
}

function isFclContainerType(value: string): value is FclContainerType {
  return FCL_CONTAINER_TYPES.some((type) => type === value)
}
