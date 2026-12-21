import {
  BuildingsIcon,
  CalendarBlankIcon,
  CurrencyDollarIcon,
  PathIcon,
  ScalesIcon,
  TagIcon,
  UserIcon,
} from "@phosphor-icons/react"
import {
  formatMoney,
  INCOTERM_OPTIONS,
  parseNumeric,
  type QuoteStatus,
} from "@workspace/quotes"
import { Button } from "@workspace/ui/components/button"
import { ButtonGroup } from "@workspace/ui/components/button-group"

import { PropertyItem } from "@/components/detail/quote-sidebar-section"
import {
  CustomerCombobox,
  type CustomerOption,
} from "@/components/shared/customer-combobox"
import { DateRangePickerInput } from "@/components/shared/date-range-picker-input"
import { FilterCombobox } from "@/components/shared/filter-combobox"
import { LabelCombobox } from "@/components/shared/label-combobox"
import {
  QuoteOwnerSelect,
  type QuoteOwnerOption,
} from "@/components/shared/quote-owner-select"
import { QuoteStatusIcon } from "@/components/shared/quote-status-icon"
import { QuoteStatusSelect } from "@/components/shared/quote-status-select"
import {
  CURRENCIES,
  DIRECTIONS,
  FREQUENCIES,
  type QuoteDraftFormValues,
} from "@/lib/quote-form-schema"

type QuoteDraftForm = {
  Field: (props: {
    name: keyof QuoteDraftFormValues
    children: (field: {
      state: { value: unknown }
      handleChange: (value: never) => void
    }) => React.ReactNode
  }) => React.ReactNode
}

function fieldString(value: unknown): string {
  return typeof value === "string" ? value : ""
}

export function QuotePropertyFields({
  form,
  disabled,
  status,
  ownerUserId,
  ownerName,
  owners,
  customerOptions,
  tierOptions,
  appliedTierName,
  onStatusChange,
  onOwnerChange,
}: {
  form: QuoteDraftForm
  disabled?: boolean
  status: string
  ownerUserId: string | null
  ownerName?: string | null
  owners: QuoteOwnerOption[]
  customerOptions: CustomerOption[]
  tierOptions: Array<{ value: string; label: string }>
  appliedTierName: string | null
  onStatusChange: (status: QuoteStatus) => void | Promise<void>
  onOwnerChange: (ownerUserId: string | null) => void | Promise<void>
}) {
  return (
    <div className="flex flex-col gap-0.5">
      <PropertyItem icon={<BuildingsIcon />} label="Customer">
        <form.Field name="customerCompanyId">
          {(idField) => (
            <form.Field name="customerName">
              {(field) => (
                <CustomerCombobox
                  value={
                    fieldString(idField.state.value) ||
                    fieldString(field.state.value)
                  }
                  options={customerOptions}
                  disabled={disabled}
                  placeholder="Select customer"
                  aria-label="Customer"
                  className="w-full max-w-full"
                  onValueChange={(next) => {
                    const match = customerOptions.find(
                      (option) => option.value === next || option.label === next
                    )
                    field.handleChange((match?.label ?? next) as never)
                    idField.handleChange(
                      (match && match.value !== match.label
                        ? match.value
                        : "") as never
                    )
                  }}
                />
              )}
            </form.Field>
          )}
        </form.Field>
      </PropertyItem>

      <PropertyItem icon={<CalendarBlankIcon />} label="Validity">
        <form.Field name="validFrom">
          {(fromField) => (
            <form.Field name="validTo">
              {(toField) => (
                <DateRangePickerInput
                  startDate={fieldString(fromField.state.value)}
                  endDate={fieldString(toField.state.value)}
                  disabled={disabled}
                  variant="ghost"
                  opens="left"
                  placeholder="Select validity"
                  aria-label="Validity period"
                  className="w-full max-w-full"
                  onRangeChange={({ startDate, endDate }) => {
                    fromField.handleChange(startDate as never)
                    toField.handleChange(endDate as never)
                  }}
                />
              )}
            </form.Field>
          )}
        </form.Field>
      </PropertyItem>

      <PropertyItem icon={<QuoteStatusIcon status={status} />} label="Status">
        <QuoteStatusSelect
          status={status}
          disabled={disabled}
          variant="field"
          onStatusChange={onStatusChange}
        />
      </PropertyItem>

      <PropertyItem icon={<UserIcon />} label="Assignee">
        <QuoteOwnerSelect
          ownerUserId={ownerUserId}
          ownerName={ownerName}
          owners={owners}
          disabled={disabled}
          variant="field"
          onOwnerChange={onOwnerChange}
        />
      </PropertyItem>

      <PropertyItem icon={<ScalesIcon />} label="Incoterm">
        <form.Field name="incoterm">
          {(field) => (
            <FilterCombobox
              value={fieldString(field.state.value)}
              options={[...INCOTERM_OPTIONS]}
              emptyLabel="None"
              placeholder="Search Incoterm"
              aria-label="Incoterm"
              disabled={disabled}
              className="w-full"
              onValueChange={(value) =>
                field.handleChange(
                  ((value as QuoteDraftFormValues["incoterm"]) || "") as never
                )
              }
            />
          )}
        </form.Field>
      </PropertyItem>

      <PropertyItem icon={<PathIcon />} label="Direction">
        <form.Field name="direction">
          {(field) => (
            <ButtonGroup aria-label="Direction" className="justify-end">
              {DIRECTIONS.map((direction) => {
                const selected = field.state.value === direction.value
                return (
                  <Button
                    key={direction.value}
                    type="button"
                    size="sm"
                    variant={selected ? "default" : "outline"}
                    disabled={disabled}
                    aria-pressed={selected}
                    className="h-7 px-2.5 text-xs"
                    onClick={() =>
                      field.handleChange(
                        (selected
                          ? ""
                          : (direction.value as QuoteDraftFormValues["direction"])) as never
                      )
                    }
                  >
                    {direction.label}
                  </Button>
                )
              })}
            </ButtonGroup>
          )}
        </form.Field>
      </PropertyItem>

      <PropertyItem icon={<CurrencyDollarIcon />} label="Currency">
        <form.Field name="displayCurrency">
          {(field) => (
            <FilterCombobox
              value={fieldString(field.state.value)}
              options={CURRENCIES.map((currency) => ({
                value: currency,
                label: currency,
              }))}
              includeEmpty={false}
              placeholder="Currency"
              aria-label="Currency"
              disabled={disabled}
              className="w-full"
              onValueChange={(value) =>
                field.handleChange((value || "USD") as never)
              }
            />
          )}
        </form.Field>
      </PropertyItem>

      <PropertyItem icon={<CalendarBlankIcon />} label="Frequency">
        <form.Field name="frequency">
          {(field) => (
            <FilterCombobox
              value={fieldString(field.state.value)}
              options={FREQUENCIES.map((item) => ({
                value: item.value,
                label: item.label,
              }))}
              includeEmpty={false}
              placeholder="Frequency"
              aria-label="Frequency"
              disabled={disabled}
              className="w-full"
              onValueChange={(value) =>
                field.handleChange(
                  ((value as QuoteDraftFormValues["frequency"]) ||
                    "once") as never
                )
              }
            />
          )}
        </form.Field>
      </PropertyItem>

      <PropertyItem
        icon={<TagIcon />}
        label="Pricing"
        infoTooltip={appliedTierName ? `Applied: ${appliedTierName}` : null}
      >
        <form.Field name="pricingTierId">
          {(field) => (
            <FilterCombobox
              value={fieldString(field.state.value)}
              options={tierOptions}
              emptyLabel="Default 10%"
              placeholder="Pricing tier"
              aria-label="Pricing tier"
              disabled={disabled}
              className="w-full"
              onValueChange={(value) => field.handleChange(value as never)}
            />
          )}
        </form.Field>
      </PropertyItem>
    </div>
  )
}

export function QuoteLabelsField({
  form,
  disabled,
  labelSuggestions,
}: {
  form: QuoteDraftForm
  disabled?: boolean
  labelSuggestions: string[]
}) {
  return (
    <form.Field name="labels">
      {(field) => (
        <LabelCombobox
          value={(field.state.value as string[]) ?? []}
          suggestions={labelSuggestions}
          disabled={disabled}
          placeholder="Search or add label"
          aria-label="Labels"
          onValueChange={(next) => field.handleChange(next as never)}
        />
      )}
    </form.Field>
  )
}

export function QuoteTotalsFields({
  sellTotal,
  buyTotal,
  displayCurrency,
}: {
  sellTotal: string | null
  buyTotal: string | null
  displayCurrency: string
}) {
  return (
    <div className="flex flex-col gap-0.5">
      <PropertyItem icon={<CurrencyDollarIcon />} label="Sell">
        <span className="text-sm font-medium tabular-nums">
          {formatMoney(parseNumeric(sellTotal), displayCurrency)}
        </span>
      </PropertyItem>
      <PropertyItem icon={<CurrencyDollarIcon />} label="Buy">
        <span className="text-sm text-muted-foreground tabular-nums">
          {formatMoney(parseNumeric(buyTotal), displayCurrency)}
        </span>
      </PropertyItem>
    </div>
  )
}
