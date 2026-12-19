import { CaretDownIcon, MagnifyingGlassIcon } from "@phosphor-icons/react"
import type { ReactFormExtendedApi } from "@tanstack/react-form"
import {
  COMPANY_TYPES,
  QUOTE_LIST_MODES,
} from "@workspace/quotes"
import { Button } from "@workspace/ui/components/button"
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@workspace/ui/components/collapsible"
import { Input } from "@workspace/ui/components/input"
import { Label } from "@workspace/ui/components/label"

import { DateRangePickerInput } from "@/components/shared/date-range-picker-input"
import { FilterCombobox } from "@/components/shared/filter-combobox"
import { LocationCombobox } from "@/components/lanes/location-combobox"
import { MultiSelectFilter } from "@/components/shared/multi-select-filter"
import type { QuoteListFilterValues } from "@/lib/quote-list-schema"

const modeOptions = QUOTE_LIST_MODES.map((mode) => ({
  value: mode.value,
  label: mode.label,
}))

const companyTypeOptions = COMPANY_TYPES.map((type) => ({
  value: type.value,
  label: type.label,
}))

type FilterForm = ReactFormExtendedApi<
  QuoteListFilterValues,
  undefined,
  undefined,
  undefined,
  undefined,
  undefined,
  undefined,
  undefined,
  undefined,
  undefined,
  undefined,
  unknown
>

export function QuoteListFiltersForm({
  form,
  ownerOptions,
  advancedOpen,
  onAdvancedOpenChange,
  activeFilterCount,
  onApplyNow,
  onClearFilters,
}: {
  form: FilterForm
  ownerOptions: Array<{ value: string; label: string }>
  advancedOpen: boolean
  onAdvancedOpenChange: (open: boolean) => void
  activeFilterCount: number
  onApplyNow: (values: QuoteListFilterValues) => void
  onClearFilters: () => void
}) {
  return (
    <form
      className="flex flex-col gap-3"
      onSubmit={(event) => {
        event.preventDefault()
        event.stopPropagation()
        void form.handleSubmit()
      }}
    >
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <form.Field name="ownerUserId">
          {(field) => (
            <FilterCombobox
              value={field.state.value}
              options={ownerOptions}
              emptyLabel="All owners"
              placeholder="All owners"
              aria-label="Owner"
              onValueChange={(value) => {
                field.handleChange(value)
                onApplyNow({ ...form.state.values, ownerUserId: value })
              }}
            />
          )}
        </form.Field>

        <form.Field name="mode">
          {(field) => (
            <MultiSelectFilter
              label="Mode"
              showLabel={false}
              options={modeOptions}
              value={field.state.value}
              emptyLabel="All modes"
              onValueChange={(value) => {
                field.handleChange(value)
                onApplyNow({ ...form.state.values, mode: value })
              }}
            />
          )}
        </form.Field>

        <form.Field name="customer">
          {(field) => (
            <div className="relative">
              <MagnifyingGlassIcon className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
              <Input
                className="pl-8"
                placeholder="Search customer"
                aria-label="Customer"
                value={field.state.value}
                onBlur={() => {
                  field.handleBlur()
                  onApplyNow({
                    ...form.state.values,
                    customer: field.state.value,
                  })
                }}
                onChange={(e) => field.handleChange(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault()
                    onApplyNow({
                      ...form.state.values,
                      customer: field.state.value,
                    })
                  }
                }}
              />
            </div>
          )}
        </form.Field>

        <form.Field name="q">
          {(field) => (
            <div className="relative">
              <MagnifyingGlassIcon className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
              <Input
                className="pl-8 font-mono"
                placeholder="Search ID"
                aria-label="Quote ID"
                value={field.state.value}
                onBlur={() => {
                  field.handleBlur()
                  onApplyNow({ ...form.state.values, q: field.state.value })
                }}
                onChange={(e) => field.handleChange(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault()
                    onApplyNow({ ...form.state.values, q: field.state.value })
                  }
                }}
              />
            </div>
          )}
        </form.Field>
      </div>

      <Collapsible open={advancedOpen} onOpenChange={onAdvancedOpenChange}>
        <div className="flex flex-wrap items-center gap-3">
          <CollapsibleTrigger
            render={
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="gap-1.5 px-0 text-muted-foreground hover:bg-transparent hover:text-foreground aria-expanded:bg-transparent aria-expanded:text-muted-foreground dark:hover:bg-transparent dark:aria-expanded:bg-transparent"
              />
            }
          >
            More filters
            <CaretDownIcon
              className={`size-3.5 transition-transform ${advancedOpen ? "rotate-180" : ""}`}
            />
          </CollapsibleTrigger>
          {activeFilterCount > 0 ? (
            <Button
              type="button"
              size="sm"
              variant="ghost"
              className="text-muted-foreground"
              onClick={onClearFilters}
            >
              Clear all
            </Button>
          ) : null}
        </div>

        <CollapsibleContent className="flex flex-col gap-3 pt-3">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <form.Field name="companyType">
              {(field) => (
                <MultiSelectFilter
                  label="Company type"
                  options={companyTypeOptions}
                  value={field.state.value}
                  emptyLabel="All types"
                  onValueChange={(value) => {
                    field.handleChange(value)
                    onApplyNow({ ...form.state.values, companyType: value })
                  }}
                />
              )}
            </form.Field>

            <div className="flex flex-col gap-1.5">
              <Label>Created within date range</Label>
              <form.Subscribe
                selector={(state) =>
                  [state.values.createdFrom, state.values.createdTo] as const
                }
              >
                {([createdFrom, createdTo]) => (
                  <DateRangePickerInput
                    startDate={createdFrom}
                    endDate={createdTo}
                    opens="right"
                    placeholder="Select created range"
                    aria-label="Created within date range"
                    onRangeChange={({ startDate, endDate }) => {
                      form.setFieldValue("createdFrom", startDate)
                      form.setFieldValue("createdTo", endDate)
                      onApplyNow({
                        ...form.state.values,
                        createdFrom: startDate,
                        createdTo: endDate,
                      })
                    }}
                  />
                )}
              </form.Subscribe>
            </div>

            <div className="flex flex-col gap-1.5">
              <Label>Expiring within date range</Label>
              <form.Subscribe
                selector={(state) =>
                  [state.values.expiringFrom, state.values.expiringTo] as const
                }
              >
                {([expiringFrom, expiringTo]) => (
                  <DateRangePickerInput
                    startDate={expiringFrom}
                    endDate={expiringTo}
                    opens="right"
                    placeholder="Select expiring range"
                    aria-label="Expiring within date range"
                    onRangeChange={({ startDate, endDate }) => {
                      form.setFieldValue("expiringFrom", startDate)
                      form.setFieldValue("expiringTo", endDate)
                      onApplyNow({
                        ...form.state.values,
                        expiringFrom: startDate,
                        expiringTo: endDate,
                      })
                    }}
                  />
                )}
              </form.Subscribe>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <form.Field name="origin">
              {(field) => (
                <div className="flex flex-col gap-1.5">
                  <Label>Origin</Label>
                  <LocationCombobox
                    value={field.state.value}
                    aria-label="Origin"
                    placeholder="Name or UNLOCODE"
                    onValueChange={(value) => {
                      field.handleChange(value)
                      onApplyNow({ ...form.state.values, origin: value })
                    }}
                  />
                </div>
              )}
            </form.Field>

            <form.Field name="pol">
              {(field) => (
                <div className="flex flex-col gap-1.5">
                  <Label>POL</Label>
                  <LocationCombobox
                    value={field.state.value}
                    aria-label="POL"
                    placeholder="Name or UNLOCODE"
                    onValueChange={(value) => {
                      field.handleChange(value)
                      onApplyNow({ ...form.state.values, pol: value })
                    }}
                  />
                </div>
              )}
            </form.Field>

            <form.Field name="pod">
              {(field) => (
                <div className="flex flex-col gap-1.5">
                  <Label>POD</Label>
                  <LocationCombobox
                    value={field.state.value}
                    aria-label="POD"
                    placeholder="Name or UNLOCODE"
                    onValueChange={(value) => {
                      field.handleChange(value)
                      onApplyNow({ ...form.state.values, pod: value })
                    }}
                  />
                </div>
              )}
            </form.Field>

            <form.Field name="destination">
              {(field) => (
                <div className="flex flex-col gap-1.5">
                  <Label>Destination</Label>
                  <LocationCombobox
                    value={field.state.value}
                    aria-label="Destination"
                    placeholder="Name or UNLOCODE"
                    onValueChange={(value) => {
                      field.handleChange(value)
                      onApplyNow({ ...form.state.values, destination: value })
                    }}
                  />
                </div>
              )}
            </form.Field>
          </div>
        </CollapsibleContent>
      </Collapsible>
    </form>
  )
}
