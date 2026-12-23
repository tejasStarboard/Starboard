import { INCOTERM_OPTIONS } from "@workspace/quotes"
import { Input } from "@workspace/ui/components/input"
import { Button } from "@workspace/ui/components/button"
import { ButtonGroup } from "@workspace/ui/components/button-group"
import { Label } from "@workspace/ui/components/label"

import { DateRangePickerInput } from "@workspace/ui/components/date-range-picker-input"
import { FilterCombobox } from "@/components/shared/filter-combobox"
import {
  CURRENCIES,
  DIRECTIONS,
  FREQUENCIES,
  type QuoteDraftFormValues,
} from "@/lib/quote-form-schema"

type QuoteHeaderFieldsProps = {
  values: Pick<
    QuoteDraftFormValues,
    | "customerName"
    | "validFrom"
    | "validTo"
    | "incoterm"
    | "direction"
    | "displayCurrency"
    | "frequency"
  >
  disabled?: boolean
  onChange: <K extends keyof QuoteDraftFormValues>(
    key: K,
    value: QuoteDraftFormValues[K]
  ) => void
}

export function QuoteHeaderFields({
  values,
  disabled = false,
  onChange,
}: QuoteHeaderFieldsProps) {
  return (
    <div className="grid gap-3 lg:grid-cols-[minmax(12rem,1.2fr)_minmax(14rem,1fr)_auto_auto_auto_auto] lg:items-end">
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="quote-customer">Customer</Label>
        <Input
          id="quote-customer"
          placeholder="Search companies…"
          value={values.customerName}
          disabled={disabled}
          onChange={(event) => onChange("customerName", event.target.value)}
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <Label>Validity period</Label>
        <DateRangePickerInput
          startDate={values.validFrom}
          endDate={values.validTo}
          disabled={disabled}
          opens="right"
          placeholder="Select validity"
          aria-label="Validity period"
          onRangeChange={({ startDate, endDate }) => {
            onChange("validFrom", startDate)
            onChange("validTo", endDate)
          }}
        />
      </div>

      <div className="flex min-w-40 flex-col gap-1.5">
        <Label>Incoterm</Label>
        <FilterCombobox
          value={values.incoterm}
          options={[...INCOTERM_OPTIONS]}
          emptyLabel="None"
          placeholder="Search Incoterm"
          aria-label="Incoterm"
          disabled={disabled}
          onValueChange={(value) =>
            onChange(
              "incoterm",
              (value as QuoteDraftFormValues["incoterm"]) || ""
            )
          }
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <Label>Direction</Label>
        <ButtonGroup aria-label="Direction">
          {DIRECTIONS.map((direction) => {
            const selected = values.direction === direction.value
            return (
              <Button
                key={direction.value}
                type="button"
                size="sm"
                variant={selected ? "default" : "outline"}
                disabled={disabled}
                aria-pressed={selected}
                className="h-8 px-3"
                onClick={() =>
                  onChange(
                    "direction",
                    selected
                      ? ""
                      : (direction.value as QuoteDraftFormValues["direction"])
                  )
                }
              >
                {direction.label}
              </Button>
            )
          })}
        </ButtonGroup>
      </div>

      <div className="flex min-w-28 flex-col gap-1.5">
        <Label>Currency</Label>
        <FilterCombobox
          value={values.displayCurrency}
          options={CURRENCIES.map((currency) => ({
            value: currency,
            label: currency,
          }))}
          includeEmpty={false}
          placeholder="Currency"
          aria-label="Currency"
          disabled={disabled}
          onValueChange={(value) => onChange("displayCurrency", value || "USD")}
        />
      </div>

      <div className="flex min-w-28 flex-col gap-1.5">
        <Label>Frequency</Label>
        <FilterCombobox
          value={values.frequency}
          options={FREQUENCIES.map((item) => ({
            value: item.value,
            label: item.label,
          }))}
          includeEmpty={false}
          placeholder="Frequency"
          aria-label="Frequency"
          disabled={disabled}
          onValueChange={(value) =>
            onChange(
              "frequency",
              (value as QuoteDraftFormValues["frequency"]) || "once"
            )
          }
        />
      </div>
    </div>
  )
}
