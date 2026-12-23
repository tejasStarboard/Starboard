import { PlusIcon, TrashIcon } from "@phosphor-icons/react"
import {
  equipmentForModes,
  type FreightContractRate,
} from "@workspace/contract"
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
import { QUIET_ROW, quietFieldEvents } from "@workspace/ui/lib/quiet-field"
import { cn } from "@workspace/ui/lib/utils"

import { ContractCurrencySelect } from "@/components/editor/contract-currency-select"
import { emptyEquipment, removeAt, replaceAt } from "@/lib/contract-rate"

export function ContractEquipmentList({
  rate,
  mode,
  currency,
  onChange,
}: {
  rate: FreightContractRate
  mode: string
  currency: string
  onChange: (rate: FreightContractRate) => void
}) {
  const typeOptions = equipmentTypeOptions(rate, mode)
  function patchEquipment(
    index: number,
    patch: Partial<(typeof rate.equipment)[number]>
  ) {
    onChange({
      ...rate,
      equipment: replaceAt(rate.equipment, index, patch),
    })
  }

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between gap-2">
        <h3 className="font-heading text-xs">Equipment cost</h3>
        <Button
          type="button"
          size="sm"
          variant="ghost"
          onClick={() =>
            onChange({
              ...rate,
              equipment: [...rate.equipment, emptyEquipment(currency)],
            })
          }
        >
          <PlusIcon className="size-4" />
          Add equipment
        </Button>
      </div>
      {rate.equipment.length === 0 ? (
        <p className="text-xs text-muted-foreground">
          No equipment on this lane yet.
        </p>
      ) : (
        <div className="flex flex-col gap-0.5">
          <div className="hidden gap-2 text-xs text-muted-foreground md:grid md:grid-cols-[minmax(0,1fr)_5.75rem_7rem_8rem_2rem] [&>span]:px-2">
            <span>Type</span>
            <span>Curr.</span>
            <span>Buy</span>
            <span>Calc</span>
            <span className="sr-only">Remove</span>
          </div>
          {rate.equipment.map((row, index) => (
            <div
              key={`${rate.id}-eq-${index}`}
              className={cn(
                "grid gap-2 md:grid-cols-[minmax(0,1fr)_5.75rem_7rem_8rem_2rem] md:items-center",
                QUIET_ROW
              )}
              {...quietFieldEvents}
            >
              <div className="flex flex-col gap-1 md:gap-0">
                <Label
                  className="md:hidden"
                  htmlFor={`eq-type-${rate.id}-${index}`}
                >
                  Type
                </Label>
                <Select
                  value={row.equipmentType}
                  onValueChange={(value) =>
                    patchEquipment(index, { equipmentType: String(value) })
                  }
                >
                  <SelectTrigger
                    id={`eq-type-${rate.id}-${index}`}
                    className="w-full"
                    aria-label="Equipment type"
                  >
                    <SelectValue>{row.equipmentType || "Type"}</SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {typeOptions.map((type) => (
                      <SelectItem key={type} value={type}>
                        {type}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex flex-col gap-1 md:gap-0">
                <Label className="md:hidden">Curr.</Label>
                <ContractCurrencySelect
                  value={row.currency}
                  fallback={currency}
                  aria-label="Equipment currency"
                  onValueChange={(next) =>
                    patchEquipment(index, { currency: next })
                  }
                />
              </div>
              <div className="flex flex-col gap-1 md:gap-0">
                <Label
                  className="md:hidden"
                  htmlFor={`eq-buy-${rate.id}-${index}`}
                >
                  Buy
                </Label>
                <Input
                  id={`eq-buy-${rate.id}-${index}`}
                  value={row.buyAmount}
                  placeholder="Set buy"
                  aria-label="Equipment buy amount"
                  onChange={(event) =>
                    patchEquipment(index, { buyAmount: event.target.value })
                  }
                />
              </div>
              <div className="flex flex-col gap-1 md:gap-0">
                <Label className="md:hidden">Calc</Label>
                <Select
                  value={row.calcMethod}
                  onValueChange={(value) =>
                    patchEquipment(index, {
                      calcMethod: value === "flat" ? "flat" : "per_unit",
                    })
                  }
                >
                  <SelectTrigger className="w-full">
                    <SelectValue>
                      {row.calcMethod === "flat" ? "Flat" : "Per unit"}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="per_unit">Per unit</SelectItem>
                    <SelectItem value="flat">Flat</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <Button
                type="button"
                size="icon-sm"
                variant="ghost"
                aria-label="Remove equipment"
                onClick={() =>
                  onChange({
                    ...rate,
                    equipment: removeAt(rate.equipment, index),
                  })
                }
              >
                <TrashIcon className="size-4" />
              </Button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

function equipmentTypeOptions(rate: FreightContractRate, mode: string) {
  const options = equipmentForModes([mode])
  const seen = new Set(options.map((type) => type.toLowerCase()))
  const extras = rate.equipment
    .map((row) => row.equipmentType.trim())
    .filter((type) => type && !seen.has(type.toLowerCase()))
  return extras.length > 0 ? [...options, ...extras] : options
}
