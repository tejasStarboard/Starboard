import { LANE_MODE_OPTIONS, isFreightLaneMode } from "@workspace/quotes"
import { Button } from "@workspace/ui/components/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@workspace/ui/components/dialog"
import { Separator } from "@workspace/ui/components/separator"
import { DateRangePickerInput } from "@workspace/ui/components/date-range-picker-input"
import { Field, FieldLabel } from "@workspace/ui/components/field"
import { Input } from "@workspace/ui/components/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select"
import { useMemo } from "react"

import { SearchCombobox } from "@/components/browse/search-combobox"
import { useCrmCarrierOptions } from "@/hooks/use-crm-company-options"
import {
  carrierFitsMode,
  type ContractCreateDraft,
} from "@/lib/contract-create"
import { CONTRACT_CURRENCIES } from "@/lib/currencies"

export function ContractCreateDialog({
  open,
  draft,
  pending,
  onOpenChange,
  onDraft,
  onCreate,
}: {
  open: boolean
  draft: ContractCreateDraft
  pending: boolean
  onOpenChange: (open: boolean) => void
  onDraft: (patch: Partial<ContractCreateDraft>) => void
  onCreate: () => void
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="gap-0 p-0 sm:max-w-lg">
        {open ? (
          <ContractCreateForm
            draft={draft}
            pending={pending}
            onOpenChange={onOpenChange}
            onDraft={onDraft}
            onCreate={onCreate}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  )
}

function ContractCreateForm({
  draft,
  pending,
  onOpenChange,
  onDraft,
  onCreate,
}: {
  draft: ContractCreateDraft
  pending: boolean
  onOpenChange: (open: boolean) => void
  onDraft: (patch: Partial<ContractCreateDraft>) => void
  onCreate: () => void
}) {
  const carriers = useCrmCarrierOptions(draft.mode)
  const carrierOptions = carriers.options
  const currencyOptions = useMemo(
    () =>
      CONTRACT_CURRENCIES.map((code) => ({
        value: code,
        label: code,
      })),
    []
  )

  return (
    <form
      className="flex flex-col"
      onSubmit={(event) => {
        event.preventDefault()
        if (!draft.name.trim() || pending) return
        onCreate()
      }}
    >
      <DialogHeader className="p-4">
        <DialogTitle>New contract</DialogTitle>
        <DialogDescription>
          Name the rate contract and set carrier, mode, and validity. Add lane
          rates on the next screen.
        </DialogDescription>
      </DialogHeader>
      <Separator />
      <div className="grid gap-3 p-4 sm:grid-cols-2">
        <Field className="sm:col-span-2">
          <FieldLabel htmlFor="create-contract-name">Name</FieldLabel>
          <Input
            id="create-contract-name"
            value={draft.name}
            onChange={(event) => onDraft({ name: event.target.value })}
            placeholder="Maersk Asia-US 2026"
            autoFocus
          />
        </Field>
        <Field>
          <FieldLabel htmlFor="create-contract-number">
            Contract number
          </FieldLabel>
          <Input
            id="create-contract-number"
            value={draft.contractNumber}
            onChange={(event) =>
              onDraft({ contractNumber: event.target.value })
            }
          />
        </Field>
        <Field>
          <FieldLabel>Carrier</FieldLabel>
          <SearchCombobox
            value={draft.carrierName}
            options={carrierOptions}
            onValueChange={(carrierName) => onDraft({ carrierName })}
            placeholder={
              carrierOptions.length > 0
                ? "Search carrier"
                : "No carriers listed"
            }
            emptyLabel={
              carrierOptions.length > 0
                ? "No matching carrier."
                : "No carriers for this mode."
            }
            allowCustom
            aria-label="Carrier"
          />
        </Field>
        <Field>
          <FieldLabel>Mode</FieldLabel>
          <Select
            value={draft.mode}
            onValueChange={(value) => {
              if (value == null || !isFreightLaneMode(String(value))) return
              const mode = value as ContractCreateDraft["mode"]
              onDraft({
                mode,
                carrierName: carrierFitsMode(draft.carrierName, mode)
                  ? draft.carrierName
                  : "",
              })
            }}
          >
            <SelectTrigger>
              <SelectValue>
                {LANE_MODE_OPTIONS.find((item) => item.value === draft.mode)
                  ?.label ?? draft.mode}
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              {LANE_MODE_OPTIONS.map((item) => (
                <SelectItem key={item.value} value={item.value}>
                  {item.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Field>
          <FieldLabel>Currency</FieldLabel>
          <SearchCombobox
            value={draft.currency}
            options={currencyOptions}
            onValueChange={(currency) => onDraft({ currency })}
            placeholder="Search currency"
            emptyLabel="No matching currency."
            allowCustom
            aria-label="Currency"
          />
        </Field>
        <Field className="sm:col-span-2">
          <FieldLabel htmlFor="create-validity">Validity</FieldLabel>
          <DateRangePickerInput
            id="create-validity"
            startDate={draft.validFrom}
            endDate={draft.validTo}
            opens="right"
            placeholder="Set validity"
            clearable
            onRangeChange={({ startDate, endDate }) =>
              onDraft({ validFrom: startDate, validTo: endDate })
            }
          />
        </Field>
      </div>
      <Separator />
      <DialogFooter className="p-4">
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={() => onOpenChange(false)}
        >
          Cancel
        </Button>
        <Button
          type="submit"
          size="sm"
          disabled={pending || !draft.name.trim()}
        >
          Create
        </Button>
      </DialogFooter>
    </form>
  )
}
