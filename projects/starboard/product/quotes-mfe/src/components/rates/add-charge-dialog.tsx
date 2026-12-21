import { formatAmount, formatQuantity } from "@workspace/quotes"
import { Button } from "@workspace/ui/components/button"
import { Checkbox } from "@workspace/ui/components/checkbox"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@workspace/ui/components/dialog"
import { Field } from "@workspace/ui/components/field"
import { Input } from "@workspace/ui/components/input"
import { Label } from "@workspace/ui/components/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select"
import { useEffect, useMemo, useState } from "react"

import { FilterCombobox } from "@/components/shared/filter-combobox"
import { currencyOptions } from "@/hooks/use-crm-company-options"
import { CURRENCIES } from "@/lib/quote-form-schema"

export type ChargeOrganization =
  | "freight"
  | "origin"
  | "destination"
  | "globals"

export type ChargeTypeOption =
  | "flat"
  | "per_container"
  | "per_teu"
  | "per_bl"
  | "per_day"
  | "per_hour"
  | "per_occurrence"

export type AddChargeDraft = {
  name: string
  organization: ChargeOrganization
  chargeType: ChargeTypeOption
  currency: string
  equipmentType: string | null
  rate: string
  freeQty: string
  minQty: string
  maxQty: string
  includedInTotal: boolean
}

type AddChargeDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  defaultCurrency?: string
  equipmentOptions?: readonly string[]
  /** When set, dialog opens in edit mode with these values. */
  initialDraft?: AddChargeDraft | null
  onAdd: (draft: AddChargeDraft) => void
}

const ORGANIZATIONS: Array<{
  value: ChargeOrganization
  label: string
}> = [
  { value: "globals", label: "Globals" },
  { value: "freight", label: "Freight" },
  { value: "origin", label: "Origin" },
  { value: "destination", label: "Destination" },
]

const CHARGE_TYPES: Array<{
  value: ChargeTypeOption
  label: string
}> = [
  { value: "flat", label: "Flat Fee" },
  { value: "per_container", label: "Per Container" },
  { value: "per_teu", label: "Per TEU" },
  { value: "per_bl", label: "Per B/L" },
  { value: "per_day", label: "Per Day" },
  { value: "per_hour", label: "Per Hour" },
  { value: "per_occurrence", label: "Per Occurrence" },
]

const ALL_EQUIPMENT = "__all__"

export function chargeTypeToCalc(chargeType: ChargeTypeOption): {
  calcMethod: string
  unit: string
  kind: string
} {
  switch (chargeType) {
    case "flat":
      return { calcMethod: "flat", unit: "Flat", kind: "fee" }
    case "per_container":
      return { calcMethod: "per_unit", unit: "Per Eq", kind: "fee" }
    case "per_teu":
      return { calcMethod: "per_unit", unit: "Per TEU", kind: "fee" }
    case "per_bl":
      return { calcMethod: "per_unit", unit: "Per B/L", kind: "fee" }
    case "per_day":
      return { calcMethod: "per_unit", unit: "Per Day", kind: "fee" }
    case "per_hour":
      return { calcMethod: "per_unit", unit: "Per Hour", kind: "fee" }
    case "per_occurrence":
      return { calcMethod: "per_unit", unit: "Per Occurrence", kind: "fee" }
  }
}

export function AddChargeDialog({
  open,
  onOpenChange,
  defaultCurrency = "USD",
  equipmentOptions = [],
  initialDraft = null,
  onAdd,
}: AddChargeDialogProps) {
  const isEdit = Boolean(initialDraft)
  const [name, setName] = useState("")
  const [organization, setOrganization] =
    useState<ChargeOrganization>("globals")
  const [chargeType, setChargeType] = useState<ChargeTypeOption>("flat")
  const [currency, setCurrency] = useState(defaultCurrency)
  const [equipmentType, setEquipmentType] = useState(ALL_EQUIPMENT)
  const [rate, setRate] = useState("")
  const [freeQty, setFreeQty] = useState("")
  const [minQty, setMinQty] = useState("")
  const [maxQty, setMaxQty] = useState("")
  const [includedInTotal, setIncludedInTotal] = useState(true)

  useEffect(() => {
    if (!open) return
    if (initialDraft) {
      setName(initialDraft.name)
      setOrganization(initialDraft.organization)
      setChargeType(initialDraft.chargeType)
      setCurrency(initialDraft.currency || defaultCurrency)
      const equipment = initialDraft.equipmentType
      setEquipmentType(
        equipment && equipmentOptions.includes(equipment)
          ? equipment
          : ALL_EQUIPMENT
      )
      setRate(initialDraft.rate)
      setFreeQty(
        initialDraft.freeQty.trim() ? formatQuantity(initialDraft.freeQty) : ""
      )
      setMinQty(
        initialDraft.minQty.trim() ? formatQuantity(initialDraft.minQty) : ""
      )
      setMaxQty(
        initialDraft.maxQty.trim() ? formatQuantity(initialDraft.maxQty) : ""
      )
      setIncludedInTotal(initialDraft.includedInTotal)
      return
    }
    setName("")
    setOrganization("globals")
    setChargeType("flat")
    setCurrency(defaultCurrency)
    setEquipmentType(ALL_EQUIPMENT)
    setRate("")
    setFreeQty("")
    setMinQty("")
    setMaxQty("")
    setIncludedInTotal(true)
  }, [defaultCurrency, equipmentOptions, initialDraft, open])

  const currencyItems = useMemo(
    () => currencyOptions(CURRENCIES, currency),
    [currency]
  )
  const organizationItems = useMemo(
    () =>
      ORGANIZATIONS.map((item) => ({ value: item.value, label: item.label })),
    []
  )
  const chargeTypeItems = useMemo(
    () =>
      CHARGE_TYPES.map((item) => ({ value: item.value, label: item.label })),
    []
  )
  const equipmentItems = useMemo(
    () => [
      { value: ALL_EQUIPMENT, label: "All container types" },
      ...equipmentOptions.map((type) => ({ value: type, label: type })),
    ],
    [equipmentOptions]
  )

  function handleOpenChange(next: boolean) {
    onOpenChange(next)
  }

  function handleSubmit() {
    const trimmed = name.trim()
    if (!trimmed) return
    onAdd({
      name: trimmed,
      organization,
      chargeType,
      currency,
      equipmentType: equipmentType === ALL_EQUIPMENT ? null : equipmentType,
      rate: formatAmount(rate),
      freeQty: freeQty.trim(),
      minQty: minQty.trim(),
      maxQty: maxQty.trim(),
      includedInTotal,
    })
    handleOpenChange(false)
  }

  const canSubmit = name.trim().length > 0

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent
        className="flex max-h-[min(90vh,40rem)] flex-col gap-4 overflow-hidden sm:max-w-md"
        showCloseButton
      >
        <DialogHeader className="shrink-0">
          <DialogTitle>
            {isEdit ? "Edit FCL Charge" : "Add FCL Charge"}
          </DialogTitle>
          <DialogDescription>
            {isEdit
              ? "Update this equipment-scoped charge line."
              : "Add an equipment-scoped charge line for this FCL rate option."}
          </DialogDescription>
        </DialogHeader>

        <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto pr-1">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="charge-name">
              Charge Name <span className="text-destructive">*</span>
            </Label>
            <Input
              id="charge-name"
              value={name}
              placeholder="e.g., Terminal Handling Charge"
              onChange={(event) => setName(event.target.value)}
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="flex min-w-0 flex-col gap-1.5">
              <Label>Organization</Label>
              <Select
                items={organizationItems}
                value={organization}
                onValueChange={(value) => {
                  if (value) setOrganization(value as ChargeOrganization)
                }}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {ORGANIZATIONS.map((item) => (
                    <SelectItem key={item.value} value={item.value}>
                      {item.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="flex min-w-0 flex-col gap-1.5">
              <Label>Charge Type</Label>
              <Select
                items={chargeTypeItems}
                value={chargeType}
                onValueChange={(value) => {
                  if (value) setChargeType(value as ChargeTypeOption)
                }}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {CHARGE_TYPES.map((item) => (
                    <SelectItem key={item.value} value={item.value}>
                      {item.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="flex min-w-0 flex-col gap-1.5">
              <Label>Currency</Label>
              <FilterCombobox
                value={currency}
                options={currencyItems}
                includeEmpty={false}
                placeholder="Search currency"
                emptyLabel="No matching currency."
                aria-label="Currency"
                onValueChange={(value) => {
                  if (value) setCurrency(value)
                }}
              />
            </div>

            <div className="flex min-w-0 flex-col gap-1.5">
              <Label>Equipment Type</Label>
              <Select
                items={equipmentItems}
                value={equipmentType}
                onValueChange={(value) => {
                  if (value) setEquipmentType(value)
                }}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="All container types" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={ALL_EQUIPMENT}>
                    All container types
                  </SelectItem>
                  {equipmentOptions.map((type) => (
                    <SelectItem key={type} value={type}>
                      {type}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="charge-rate">Rate ($)</Label>
            <Input
              id="charge-rate"
              value={rate}
              inputMode="decimal"
              placeholder="0.00"
              onChange={(event) => setRate(event.target.value)}
              onBlur={() => {
                if (rate.trim()) setRate(formatAmount(rate))
              }}
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="flex min-w-0 flex-col gap-1.5">
              <Label htmlFor="charge-free">Free</Label>
              <Input
                id="charge-free"
                value={freeQty}
                inputMode="numeric"
                placeholder="—"
                onChange={(event) => setFreeQty(event.target.value)}
                onBlur={() => {
                  if (freeQty.trim()) setFreeQty(formatQuantity(freeQty))
                }}
              />
            </div>
            <div className="flex min-w-0 flex-col gap-1.5">
              <Label htmlFor="charge-min">Min</Label>
              <Input
                id="charge-min"
                value={minQty}
                inputMode="numeric"
                placeholder="—"
                onChange={(event) => setMinQty(event.target.value)}
                onBlur={() => {
                  if (minQty.trim()) setMinQty(formatQuantity(minQty))
                }}
              />
            </div>
            <div className="flex min-w-0 flex-col gap-1.5">
              <Label htmlFor="charge-max">Max</Label>
              <Input
                id="charge-max"
                value={maxQty}
                inputMode="numeric"
                placeholder="—"
                onChange={(event) => setMaxQty(event.target.value)}
                onBlur={() => {
                  if (maxQty.trim()) setMaxQty(formatQuantity(maxQty))
                }}
              />
            </div>
          </div>

          <Field orientation="horizontal">
            <Checkbox
              id="charge-include-total"
              checked={includedInTotal}
              onCheckedChange={(checked) =>
                setIncludedInTotal(checked === true)
              }
            />
            <Label htmlFor="charge-include-total">Include in total</Label>
          </Field>
        </div>

        <DialogFooter className="shrink-0">
          <Button
            type="button"
            variant="outline"
            onClick={() => handleOpenChange(false)}
          >
            Cancel
          </Button>
          <Button type="button" disabled={!canSubmit} onClick={handleSubmit}>
            {isEdit ? "Save Charge" : "Add Charge"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
