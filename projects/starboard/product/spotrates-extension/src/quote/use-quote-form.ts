import { useForm } from "@tanstack/react-form"

import {
  quoteFormDefaults,
  quoteFormSchema,
  type QuoteFormValues,
} from "@/quote/quote-form-schema"
import { toastInvalidSubmit } from "@/toast"

/** The FCL quote form. The page holds it, so its values can head the panel. */
export function useQuoteForm(onSearch: (values: QuoteFormValues) => void) {
  return useForm({
    defaultValues: quoteFormDefaults,
    validators: {
      onSubmit: quoteFormSchema,
    },
    onSubmitInvalid: ({ formApi }) => {
      toastInvalidSubmit(formApi)
    },
    onSubmit: ({ value }) => {
      onSearch(value)
    },
  })
}

export type QuoteFormApi = ReturnType<typeof useQuoteForm>
