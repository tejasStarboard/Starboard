import { useForm } from "@tanstack/react-form"
import { useRef, useState } from "react"

import {
  buildSavePayload,
  quoteDetailToFormValues,
  quoteDraftFormSchema,
  type QuoteDraftFormValues,
} from "@/lib/quote-form-schema"
import type { RateLaneSave } from "@/lib/quote-rate-save"
import type { QuoteDetail } from "@/lib/quotes-api.types"

export function quoteDetailFormKey(detail: QuoteDetail) {
  return `${detail.quote.id}-${detail.quote.updatedAt}`
}

export function useQuoteDraftForm(
  detail: QuoteDetail,
  defaultTierId: string,
  onSave: (payload: Record<string, unknown>) => Promise<void>,
  getRateSaves?: () => Record<string, RateLaneSave>
) {
  const [formDefaults] = useState(() =>
    quoteDetailToFormValues(detail, defaultTierId)
  )
  const getRateSavesRef = useRef(getRateSaves)
  getRateSavesRef.current = getRateSaves

  const form = useForm({
    defaultValues: formDefaults,
    validators: {
      onSubmit: quoteDraftFormSchema,
    },
    onSubmit: async ({ value }) => {
      await onSave(
        buildSavePayload(detail, value, getRateSavesRef.current?.() ?? {})
      )
    },
  })

  return { form, formDefaults }
}

export type QuoteDraftFormApi = ReturnType<
  typeof useQuoteDraftForm
>["form"]

export type { QuoteDraftFormValues }
