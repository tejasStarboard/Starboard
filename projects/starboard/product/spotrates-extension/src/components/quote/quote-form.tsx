import { CalendarBlankIcon } from "@phosphor-icons/react"
import { Button } from "@workspace/ui/components/button"
import { Field, FieldGroup } from "@workspace/ui/components/field"
import { Input } from "@workspace/ui/components/input"

import { ContainerLoadFields } from "@/components/quote/container-load-fields"
import { PropertyField } from "@/components/quote/property-field"
import {
  isFieldInvalid,
  QuoteRouteFields,
} from "@/components/quote/quote-route-fields"
import type { QuoteFormApi } from "@/quote/use-quote-form"

type QuoteFormProps = {
  form: QuoteFormApi
  searching: boolean
  canSearch: boolean
}

export function QuoteForm({ form, searching, canSearch }: QuoteFormProps) {
  return (
    <form
      className="flex flex-col gap-3 text-sm"
      onSubmit={(event) => {
        event.preventDefault()
        event.stopPropagation()
        void form.handleSubmit()
      }}
    >
      <FieldGroup className="gap-0.5">
        <form.Field name="origin">
          {(originField) => (
            <form.Field name="destination">
              {(destinationField) => (
                <QuoteRouteFields
                  origin={{
                    value: originField.state.value,
                    invalid: isFieldInvalid(originField),
                    onBlur: originField.handleBlur,
                    onChange: originField.handleChange,
                  }}
                  destination={{
                    value: destinationField.state.value,
                    invalid: isFieldInvalid(destinationField),
                    onBlur: destinationField.handleBlur,
                    onChange: destinationField.handleChange,
                  }}
                />
              )}
            </form.Field>
          )}
        </form.Field>
        <form.Field name="etd">
          {(field) => {
            const isInvalid = isFieldInvalid(field)
            return (
              <PropertyField
                id="etd"
                icon={<CalendarBlankIcon />}
                label="ETD"
                invalid={isInvalid}
              >
                <Input
                  id="etd"
                  type="date"
                  value={field.state.value}
                  aria-invalid={isInvalid || undefined}
                  onBlur={field.handleBlur}
                  onChange={(event) => field.handleChange(event.target.value)}
                />
              </PropertyField>
            )
          }}
        </form.Field>
        <form.Field name="containers">
          {(field) => {
            const isInvalid = isFieldInvalid(field)
            return (
              <Field data-invalid={isInvalid || undefined} className="mt-2">
                <ContainerLoadFields
                  containers={field.state.value}
                  onChange={field.handleChange}
                />
              </Field>
            )
          }}
        </form.Field>
      </FieldGroup>
      <Button
        type="submit"
        size="lg"
        className="w-full"
        disabled={searching || !canSearch}
      >
        {searching ? "Getting rates…" : "Get rates"}
      </Button>
    </form>
  )
}
