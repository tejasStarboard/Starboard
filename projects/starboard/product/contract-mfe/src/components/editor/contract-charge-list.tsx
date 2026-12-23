import { PlusIcon, TrashIcon } from "@phosphor-icons/react"
import {
  chargeEquipmentTypes,
  equipmentForModes,
  serializeChargeEquipment,
  type FreightContractRate,
} from "@workspace/contract"
import { CHARGE_LINE_KINDS } from "@workspace/quotes"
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

import { SearchMultiCombobox } from "@/components/browse/search-multi-combobox"
import { ContractCurrencySelect } from "@/components/editor/contract-currency-select"
import { chargeKindLabel } from "@/lib/charge-kind"
import { emptyCharge, removeAt, replaceAt } from "@/lib/contract-rate"

export function ContractChargeList({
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
  const equipmentOptions = chargeEquipmentOptions(rate, mode)

  function patchCharge(
    index: number,
    patch: Partial<(typeof rate.charges)[number]>
  ) {
    onChange({
      ...rate,
      charges: replaceAt(rate.charges, index, patch),
    })
  }

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between gap-2">
        <h3 className="font-heading text-xs">Additional charges</h3>
        <Button
          type="button"
          size="sm"
          variant="ghost"
          onClick={() =>
            onChange({
              ...rate,
              charges: [...rate.charges, emptyCharge(currency)],
            })
          }
        >
          <PlusIcon className="size-4" />
          Add charge
        </Button>
      </div>
      {rate.charges.length === 0 ? (
        <p className="text-xs text-muted-foreground">
          No extra charges on this lane yet.
        </p>
      ) : (
        <div className="flex flex-col gap-0.5">
          <div className="hidden gap-2 text-xs text-muted-foreground md:grid md:grid-cols-[minmax(0,1.1fr)_7.5rem_5.75rem_6.5rem_minmax(0,1.1fr)_2rem] [&>span]:px-2">
            <span>Charge</span>
            <span>Kind</span>
            <span>Curr.</span>
            <span>Buy</span>
            <span>Equipment</span>
            <span className="sr-only">Remove</span>
          </div>
          {rate.charges.map((row, index) => (
            <div
              key={`${rate.id}-ch-${index}`}
              className={cn(
                "grid gap-2 md:grid-cols-[minmax(0,1.1fr)_7.5rem_5.75rem_6.5rem_minmax(0,1.1fr)_2rem] md:items-center",
                QUIET_ROW
              )}
              {...quietFieldEvents}
            >
              <div className="flex flex-col gap-1 md:gap-0">
                <Label
                  className="md:hidden"
                  htmlFor={`ch-name-${rate.id}-${index}`}
                >
                  Charge
                </Label>
                <Input
                  id={`ch-name-${rate.id}-${index}`}
                  value={row.name}
                  placeholder="Set name"
                  aria-label="Charge name"
                  onChange={(event) =>
                    patchCharge(index, { name: event.target.value })
                  }
                />
              </div>
              <div className="flex flex-col gap-1 md:gap-0">
                <Label className="md:hidden">Kind</Label>
                <Select
                  value={row.kind}
                  onValueChange={(value) =>
                    patchCharge(index, { kind: String(value) })
                  }
                >
                  <SelectTrigger className="w-full" aria-label="Charge kind">
                    <SelectValue>{chargeKindLabel(row.kind)}</SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {CHARGE_LINE_KINDS.map((kind) => (
                      <SelectItem key={kind} value={kind}>
                        {chargeKindLabel(kind)}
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
                  aria-label="Charge currency"
                  onValueChange={(next) =>
                    patchCharge(index, { currency: next })
                  }
                />
              </div>
              <div className="flex flex-col gap-1 md:gap-0">
                <Label
                  className="md:hidden"
                  htmlFor={`ch-buy-${rate.id}-${index}`}
                >
                  Buy
                </Label>
                <Input
                  id={`ch-buy-${rate.id}-${index}`}
                  value={row.buyAmount}
                  placeholder="Set buy"
                  aria-label="Charge buy amount"
                  onChange={(event) =>
                    patchCharge(index, { buyAmount: event.target.value })
                  }
                />
              </div>
              <div className="flex flex-col gap-1 md:gap-0">
                <Label className="md:hidden">Equipment</Label>
                <SearchMultiCombobox
                  value={chargeEquipmentTypes(row.equipmentType)}
                  options={equipmentOptions}
                  onValueChange={(types) =>
                    patchCharge(index, {
                      equipmentType: serializeChargeEquipment(types),
                    })
                  }
                  placeholder="All equipment"
                  emptyLabel="No equipment found."
                  aria-label="Charge equipment"
                />
              </div>
              <Button
                type="button"
                size="icon-sm"
                variant="ghost"
                aria-label="Remove charge"
                onClick={() =>
                  onChange({
                    ...rate,
                    charges: removeAt(rate.charges, index),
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

function chargeEquipmentOptions(rate: FreightContractRate, mode: string) {
  const types = [
    ...rate.equipment.map((row) => row.equipmentType.trim()).filter(Boolean),
    ...equipmentForModes([mode]),
  ]
  const seen = new Set<string>()
  return types.flatMap((type) => {
    const key = type.toLowerCase()
    if (seen.has(key)) return []
    seen.add(key)
    return [{ value: type, label: type }]
  })
}
