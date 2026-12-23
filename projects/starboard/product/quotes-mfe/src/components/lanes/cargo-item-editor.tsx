import { CopyIcon, TrashIcon } from "@phosphor-icons/react"
import { Button } from "@workspace/ui/components/button"
import { Checkbox } from "@workspace/ui/components/checkbox"
import { Input } from "@workspace/ui/components/input"
import { Label } from "@workspace/ui/components/label"
import {
  ToggleGroup,
  ToggleGroupItem,
} from "@workspace/ui/components/toggle-group"
import { cn } from "@workspace/ui/lib/utils"

import { QuietRow } from "@/components/shared/quiet-row"
import {
  CARGO_FLAGS,
  CARGO_TYPE_LABELS,
  CARGO_TYPES,
} from "@/lib/freight/cargo"
import type { CargoDraftValues } from "@/lib/quote-form-schema"

export function CargoItemEditor({
  item,
  index,
  disabled,
  canDelete,
  onChange,
  onDuplicate,
  onDelete,
}: {
  item: CargoDraftValues
  index: number
  disabled?: boolean
  canDelete: boolean
  onChange: (item: CargoDraftValues) => void
  onDuplicate: () => void
  onDelete: () => void
}) {
  return (
    <div className="flex flex-col gap-3 rounded-md border p-3">
      <div className="flex items-start justify-between gap-2">
        <div className="text-sm font-medium">Cargo item {index + 1}</div>
        <div className="flex items-center gap-1">
          <Button
            type="button"
            size="icon-xs"
            variant="ghost"
            disabled={disabled}
            aria-label="Duplicate cargo item"
            onClick={onDuplicate}
          >
            <CopyIcon className="size-3.5" />
          </Button>
          <Button
            type="button"
            size="icon-xs"
            variant="ghost"
            disabled={disabled || !canDelete}
            aria-label="Delete cargo item"
            onClick={onDelete}
          >
            <TrashIcon className="size-3.5" />
          </Button>
        </div>
      </div>

      <div className="flex flex-wrap gap-3 text-xs">
        {CARGO_FLAGS.map(([key, label]) => (
          <Label
            key={key}
            className="inline-flex items-center gap-1.5 font-normal"
          >
            <Checkbox
              checked={item[key]}
              disabled={disabled}
              className="size-3.5"
              onCheckedChange={(checked) =>
                onChange({ ...item, [key]: checked === true })
              }
            />
            {label}
          </Label>
        ))}
      </div>

      <ToggleGroup
        value={[item.cargoType]}
        disabled={disabled}
        onValueChange={(next) => {
          const value = next[0] as CargoDraftValues["cargoType"] | undefined
          if (!value) return
          onChange({ ...item, cargoType: value })
        }}
        className="flex flex-wrap"
      >
        {CARGO_TYPES.map((type) => (
          <ToggleGroupItem
            key={type}
            value={type}
            className={cn(
              "px-3 data-[state=on]:bg-primary data-[state=on]:text-primary-foreground"
            )}
          >
            {CARGO_TYPE_LABELS[type]}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>

      <div className="flex max-w-sm flex-col gap-0.5">
        <QuietRow label="Pieces">
          <Input
            aria-label="Pieces"
            value={item.pieces}
            disabled={disabled}
            inputMode="numeric"
            placeholder="Set pieces"
            onChange={(event) =>
              onChange({ ...item, pieces: event.target.value })
            }
          />
        </QuietRow>
        <QuietRow label="Gross weight (kg)">
          <Input
            aria-label="Gross weight (kg)"
            value={item.weightKg}
            disabled={disabled}
            inputMode="decimal"
            placeholder="Set weight"
            onChange={(event) =>
              onChange({ ...item, weightKg: event.target.value })
            }
          />
        </QuietRow>
        <QuietRow label="Volume (cbm)">
          <Input
            aria-label="Volume (cbm)"
            value={item.volumeCbm}
            disabled={disabled}
            inputMode="decimal"
            placeholder="Set volume"
            onChange={(event) =>
              onChange({ ...item, volumeCbm: event.target.value })
            }
          />
        </QuietRow>
        {item.cargoType !== "weight" ? (
          <QuietRow label="Dimensions (cm)">
            <Input
              aria-label="Length cm"
              value={item.lengthCm}
              disabled={disabled}
              inputMode="decimal"
              placeholder="Length"
              className="w-20"
              onChange={(event) =>
                onChange({ ...item, lengthCm: event.target.value })
              }
            />
            <Input
              aria-label="Width cm"
              value={item.widthCm}
              disabled={disabled}
              inputMode="decimal"
              placeholder="Width"
              className="w-20"
              onChange={(event) =>
                onChange({ ...item, widthCm: event.target.value })
              }
            />
            <Input
              aria-label="Height cm"
              value={item.heightCm}
              disabled={disabled}
              inputMode="decimal"
              placeholder="Height"
              className="w-20"
              onChange={(event) =>
                onChange({ ...item, heightCm: event.target.value })
              }
            />
          </QuietRow>
        ) : null}
      </div>
    </div>
  )
}
