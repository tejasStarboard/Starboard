import { PackageIcon, ScalesIcon } from "@phosphor-icons/react"
import { useForm } from "@tanstack/react-form"
import { Button } from "@workspace/ui/components/button"
import { FieldGroup } from "@workspace/ui/components/field"

import {
  isFieldInvalid,
  QuoteRouteFields,
} from "@/components/quote/quote-route-fields"
import { QuoteNumberField } from "@/components/quote/stub-quote-fields"
import {
  airQuoteFormDefaults,
  airQuoteFormSchema,
} from "@/quote/stub-quote-schema"
import { toastInvalidSubmit } from "@/toast"

export function AirQuoteForm() {
  const form = useForm({
    defaultValues: airQuoteFormDefaults,
    validators: {
      onSubmit: airQuoteFormSchema,
    },
    onSubmitInvalid: ({ formApi }) => {
      toastInvalidSubmit(formApi)
    },
  })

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
        <form.Field name="pieces">
          {(field) => (
            <QuoteNumberField
              id="air-pieces"
              icon={<PackageIcon />}
              label="Pieces"
              value={field.state.value}
              invalid={isFieldInvalid(field)}
              onBlur={field.handleBlur}
              onChange={field.handleChange}
            />
          )}
        </form.Field>
        <form.Field name="weightKg">
          {(field) => (
            <QuoteNumberField
              id="air-weight"
              icon={<ScalesIcon />}
              label="Weight (kg)"
              value={field.state.value}
              invalid={isFieldInvalid(field)}
              onBlur={field.handleBlur}
              onChange={field.handleChange}
            />
          )}
        </form.Field>
      </FieldGroup>
      <Button type="submit" size="lg" className="w-full">
        Get rates
      </Button>
    </form>
  )
}
