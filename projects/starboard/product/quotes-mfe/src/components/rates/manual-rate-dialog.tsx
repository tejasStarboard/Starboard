import { formatAmount } from "@workspace/quotes"
import { Button } from "@workspace/ui/components/button"
import { ButtonGroup } from "@workspace/ui/components/button-group"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@workspace/ui/components/dialog"
import { DateRangePickerInput } from "@workspace/ui/components/date-range-picker-input"
import { Input } from "@workspace/ui/components/input"
import { useEffect, useMemo, useState } from "react"

import { CustomerCombobox } from "@/components/shared/customer-combobox"
import { FilterCombobox } from "@/components/shared/filter-combobox"
import { QuietRow } from "@/components/shared/quiet-row"
import {
  currencyOptions,
  useCrmCarrierOptions,
  useVendorOptions,
} from "@/hooks/use-crm-company-options"
import { containerTypeLabel } from "@/lib/freight/containers"
import { CURRENCIES } from "@/lib/quote-form-schema"
import type { SpotLane } from "@/lib/spot-rate-search"
import { Separator } from "@workspace/ui/components/separator"

export type ManualEquipmentRate = {
  equipmentType: string
  quantity: number
  buyAmount: string
}

export type ManualRateDraft = {
  vendor: string
  vendorCompanyId: string | null
  carrier: string
  currency: string
  validFrom: string
  validTo: string
  flatRate: boolean
  buyAmount: string
  equipmentRates: ManualEquipmentRate[]
}

type ManualRateDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  defaultCurrency?: string
  containers?: SpotLane["containers"]
  onAdd: (draft: ManualRateDraft) => void
}

function quoteEquipment(containers: SpotLane["containers"]) {
  const quantities = new Map<string, number>()
  for (const container of containers) {
    const equipmentType = container.containerType.trim()
    if (!equipmentType) continue
    const qty = container.qty > 0 ? container.qty : 1
    quantities.set(equipmentType, (quantities.get(equipmentType) ?? 0) + qty)
  }
  return [...quantities].map(([equipmentType, quantity]) => ({
    equipmentType,
    quantity,
    buyAmount: "",
  }))
}

export function ManualRateDialog({
  open,
  onOpenChange,
  defaultCurrency = "USD",
  containers = [],
  onAdd,
}: ManualRateDialogProps) {
  const equipment = useMemo(() => quoteEquipment(containers), [containers])
  const [vendor, setVendor] = useState("")
  const [vendorCompanyId, setVendorCompanyId] = useState<string | null>(null)
  const [carrier, setCarrier] = useState("")
  const [currency, setCurrency] = useState(defaultCurrency)
  const [validFrom, setValidFrom] = useState("")
  const [validTo, setValidTo] = useState("")
  const [flatRate, setFlatRate] = useState(equipment.length === 0)
  const [buyAmount, setBuyAmount] = useState("")
  const [equipmentRates, setEquipmentRates] = useState(equipment)

  const currencyItems = useMemo(
    () => currencyOptions(CURRENCIES, currency),
    [currency]
  )
  const vendors = useVendorOptions({ enabled: open })
  const carriers = useCrmCarrierOptions({ enabled: open })
  const vendorOptions = vendors.options
  const canAdd = flatRate || equipmentRates.length > 0

  function reset() {
    const nextEquipment = quoteEquipment(containers)
    setVendor("")
    setVendorCompanyId(null)
    setCarrier("")
    setCurrency(defaultCurrency)
    setValidFrom("")
    setValidTo("")
    setFlatRate(nextEquipment.length === 0)
    setBuyAmount("")
    setEquipmentRates(nextEquipment)
  }

  useEffect(() => {
    if (!open) return
    const nextEquipment = quoteEquipment(containers)
    setEquipmentRates(nextEquipment)
    setFlatRate(nextEquipment.length === 0)
  }, [open])

  function handleOpenChange(next: boolean) {
    if (!next) reset()
    onOpenChange(next)
  }

  function handleAdd() {
    if (!canAdd) return
    onAdd({
      vendor: vendor.trim(),
      vendorCompanyId,
      carrier: carrier.trim(),
      currency,
      validFrom,
      validTo,
      flatRate,
      buyAmount: formatAmount(buyAmount),
      equipmentRates: equipmentRates.map((rate) => ({
        ...rate,
        buyAmount: formatAmount(rate.buyAmount),
      })),
    })
    handleOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="gap-0 p-0 sm:max-w-md" showCloseButton>
        <DialogHeader className="p-4">
          <DialogTitle>Add Ocean FCL Rate Manually</DialogTitle>
          <DialogDescription>
            Create a manual rate option for this quote.
          </DialogDescription>
        </DialogHeader>

        <Separator />

        <div className="flex flex-col gap-4 p-4">
          <div className="flex flex-col gap-2">
            <QuietRow label="Vendor">
              <CustomerCombobox
                value={vendorCompanyId || vendor}
                options={vendorOptions}
                placeholder="Search vendor…"
                aria-label="Vendor"
                className="w-full"
                onValueChange={(next) => {
                  const match = vendorOptions.find(
                    (option) => option.value === next || option.label === next
                  )
                  setVendor(match?.label ?? next)
                  setVendorCompanyId(match?.value ?? null)
                }}
              />
            </QuietRow>

            <QuietRow label="Carrier">
              <CustomerCombobox
                value={carrier}
                options={carriers.options}
                placeholder="Search carrier…"
                aria-label="Carrier"
                className="w-full"
                onValueChange={setCarrier}
              />
            </QuietRow>

            <QuietRow label="Currency">
              <FilterCombobox
                value={currency}
                options={currencyItems}
                includeEmpty={false}
                placeholder="Search currency"
                emptyLabel="No matching currency."
                aria-label="Currency"
                className="w-full"
                onValueChange={(value) => {
                  if (value) setCurrency(value)
                }}
              />
            </QuietRow>

            <QuietRow
              label="Validity"
              htmlFor="manual-validity"
              infoTooltip="A validity period is required to save this rate for reuse on future quotes."
            >
              <DateRangePickerInput
                id="manual-validity"
                startDate={validFrom}
                endDate={validTo}
                opens="left"
                placeholder="Set validity"
                variant="ghost"
                clearable
                className="w-full"
                onRangeChange={({ startDate, endDate }) => {
                  setValidFrom(startDate)
                  setValidTo(endDate)
                }}
              />
            </QuietRow>
          </div>
          <div className="flex flex-col gap-2">
            <QuietRow label="Rate">
              <ButtonGroup aria-label="Rate">
                <Button
                  type="button"
                  size="sm"
                  variant={flatRate ? "outline" : "default"}
                  aria-pressed={!flatRate}
                  disabled={equipment.length === 0}
                  className="h-7 px-2.5 text-xs"
                  onClick={() => setFlatRate(false)}
                >
                  Per equipment
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant={flatRate ? "default" : "outline"}
                  aria-pressed={flatRate}
                  className="h-7 px-2.5 text-xs"
                  onClick={() => setFlatRate(true)}
                >
                  Flat rate
                </Button>
              </ButtonGroup>
            </QuietRow>

            {flatRate ? (
              <QuietRow label={`Buy (${currency})`} htmlFor="manual-buy">
                <Input
                  id="manual-buy"
                  value={buyAmount}
                  inputMode="decimal"
                  placeholder="0.00"
                  className="w-full"
                  onChange={(event) => setBuyAmount(event.target.value)}
                  onBlur={() => {
                    if (buyAmount.trim()) setBuyAmount(formatAmount(buyAmount))
                  }}
                />
              </QuietRow>
            ) : equipmentRates.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                Add container types on the quote to set a rate for each one.
              </p>
            ) : (
              equipmentRates.map((rate) => (
                <QuietRow
                  key={rate.equipmentType}
                  label={containerTypeLabel(rate.equipmentType)}
                  htmlFor={`manual-buy-${rate.equipmentType}`}
                >
                  <Input
                    id={`manual-buy-${rate.equipmentType}`}
                    value={rate.buyAmount}
                    inputMode="decimal"
                    placeholder="0.00"
                    aria-label={`${containerTypeLabel(rate.equipmentType)} buy`}
                    className="w-full"
                    onChange={(event) => {
                      const buy = event.target.value
                      setEquipmentRates((current) =>
                        current.map((item) =>
                          item.equipmentType === rate.equipmentType
                            ? { ...item, buyAmount: buy }
                            : item
                        )
                      )
                    }}
                    onBlur={() => {
                      if (!rate.buyAmount.trim()) return
                      setEquipmentRates((current) =>
                        current.map((item) =>
                          item.equipmentType === rate.equipmentType
                            ? {
                                ...item,
                                buyAmount: formatAmount(item.buyAmount),
                              }
                            : item
                        )
                      )
                    }}
                  />
                </QuietRow>
              ))
            )}
          </div>
        </div>

        <Separator />

        <DialogFooter className="p-4">
          <Button
            type="button"
            variant="outline"
            onClick={() => handleOpenChange(false)}
          >
            Cancel
          </Button>
          <Button type="button" disabled={!canAdd} onClick={handleAdd}>
            Add Rate
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
