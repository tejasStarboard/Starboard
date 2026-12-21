import { formatAmount } from "@workspace/quotes"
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
import { Input } from "@workspace/ui/components/input"
import { Label } from "@workspace/ui/components/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select"
import { Switch } from "@workspace/ui/components/switch"
import { useMemo, useState } from "react"

import { CustomerCombobox } from "@/components/shared/customer-combobox"
import { FilterCombobox } from "@/components/shared/filter-combobox"
import {
  currencyOptions,
  useCrmCarrierOptions,
  useVendorOptions,
} from "@/hooks/use-crm-company-options"
import { CURRENCIES } from "@/lib/quote-form-schema"

export type ManualRateDraft = {
  vendor: string
  vendorCompanyId: string | null
  carrier: string
  currency: string
  validFrom: string
  validTo: string
  equipmentType: string
  flatRate: boolean
  buyAmount: string
}

type ManualRateDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  defaultCurrency?: string
  equipmentOptions?: string[]
  onAdd: (draft: ManualRateDraft) => void
}

const DEFAULT_EQUIPMENT = ["20GP", "40GP", "40HC", "45HC"]

export function ManualRateDialog({
  open,
  onOpenChange,
  defaultCurrency = "USD",
  equipmentOptions = DEFAULT_EQUIPMENT,
  onAdd,
}: ManualRateDialogProps) {
  const [vendor, setVendor] = useState("")
  const [vendorCompanyId, setVendorCompanyId] = useState<string | null>(null)
  const [carrier, setCarrier] = useState("")
  const [currency, setCurrency] = useState(defaultCurrency)
  const [validFrom, setValidFrom] = useState("")
  const [validTo, setValidTo] = useState("")
  const [equipmentType, setEquipmentType] = useState(
    equipmentOptions[0] ?? "40HC"
  )
  const [equipmentEnabled, setEquipmentEnabled] = useState(true)
  const [flatRate, setFlatRate] = useState(false)
  const [buyAmount, setBuyAmount] = useState("")

  const currencyItems = useMemo(
    () => currencyOptions(CURRENCIES, currency),
    [currency]
  )
  const vendors = useVendorOptions({ enabled: open })
  const carriers = useCrmCarrierOptions({ enabled: open })
  const vendorOptions = vendors.options

  function reset() {
    setVendor("")
    setVendorCompanyId(null)
    setCarrier("")
    setCurrency(defaultCurrency)
    setValidFrom("")
    setValidTo("")
    setEquipmentType(equipmentOptions[0] ?? "40HC")
    setEquipmentEnabled(true)
    setFlatRate(false)
    setBuyAmount("")
  }

  function handleOpenChange(next: boolean) {
    if (!next) reset()
    onOpenChange(next)
  }

  function handleAdd() {
    if (!equipmentEnabled) return
    onAdd({
      vendor: vendor.trim(),
      vendorCompanyId,
      carrier: carrier.trim(),
      currency,
      validFrom,
      validTo,
      equipmentType,
      flatRate,
      buyAmount: formatAmount(buyAmount),
    })
    handleOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-lg" showCloseButton>
        <DialogHeader>
          <DialogTitle>Add Ocean FCL Rate Manually</DialogTitle>
          <DialogDescription>
            Create a manual rate option for this quote.
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="manual-vendor">Vendor</Label>
            <CustomerCombobox
              value={vendorCompanyId || vendor}
              options={vendorOptions}
              placeholder="Search vendor…"
              aria-label="Vendor"
              onValueChange={(next) => {
                const match = vendorOptions.find(
                  (option) => option.value === next || option.label === next
                )
                setVendor(match?.label ?? next)
                setVendorCompanyId(match?.value ?? null)
              }}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <Label>Carrier</Label>
            <CustomerCombobox
              value={carrier}
              options={carriers.options}
              placeholder="Search carrier…"
              aria-label="Carrier"
              onValueChange={setCarrier}
            />
          </div>

          <div className="flex flex-col gap-1.5">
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

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="manual-valid-from">Valid From</Label>
              <Input
                id="manual-valid-from"
                type="date"
                value={validFrom}
                onChange={(event) => setValidFrom(event.target.value)}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="manual-valid-to">Valid Until</Label>
              <Input
                id="manual-valid-to"
                type="date"
                value={validTo}
                onChange={(event) => setValidTo(event.target.value)}
              />
            </div>
          </div>
          <p className="text-xs text-muted-foreground">
            Both validity dates required to save this rate for reuse on future
            quotes.
          </p>

          <div className="flex flex-col gap-3 border p-3">
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs font-medium">
                Equipment-specific rates
              </span>
              <div className="flex items-center gap-2">
                <span className="text-xs text-muted-foreground">Flat rate</span>
                <Switch
                  checked={flatRate}
                  onCheckedChange={setFlatRate}
                  aria-label="Flat rate"
                />
              </div>
            </div>

            <Label className="inline-flex items-center gap-2 text-sm">
              <Checkbox
                checked={equipmentEnabled}
                onCheckedChange={(checked) =>
                  setEquipmentEnabled(checked === true)
                }
              />
              <Select
                items={equipmentOptions.map((type) => ({
                  value: type,
                  label: type,
                }))}
                value={equipmentType}
                onValueChange={(value) => {
                  if (value) setEquipmentType(value)
                }}
              >
                <SelectTrigger className="h-8 w-28">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {equipmentOptions.map((type) => (
                    <SelectItem key={type} value={type}>
                      {type}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Label>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="manual-buy">Buy ($)</Label>
              <Input
                id="manual-buy"
                value={buyAmount}
                inputMode="decimal"
                placeholder="0.00"
                disabled={!equipmentEnabled}
                onChange={(event) => setBuyAmount(event.target.value)}
                onBlur={() => {
                  if (buyAmount.trim()) setBuyAmount(formatAmount(buyAmount))
                }}
              />
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => handleOpenChange(false)}
          >
            Cancel
          </Button>
          <Button
            type="button"
            disabled={!equipmentEnabled}
            onClick={handleAdd}
          >
            Add Rate
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
