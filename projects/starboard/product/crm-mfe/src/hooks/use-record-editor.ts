import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useNavigate } from "@tanstack/react-router"
import { toast, useQueryErrorToast } from "@workspace/shell-kit"
import { useEffect, useState } from "react"

import {
  applyRateRequest,
  convertLead,
  createOpportunityQuote,
  createQuoteFromPayload,
  linkOpportunityQuote,
  receiveRateRequest,
} from "@/lib/crm-api"
import { crmKeys } from "@/lib/crm-query-keys"
import {
  browseRoute,
  CRM_BROWSE,
  type CrmBrowseKind,
} from "@/lib/object-config"
import { deactivateRecord, getRecord, updateRecord } from "@/lib/record-api"

export function useRecordEditor(kind: CrmBrowseKind, id: string) {
  const config = CRM_BROWSE[kind]
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const detail = useQuery({
    queryKey: crmKeys.detail(kind, id),
    queryFn: () => getRecord(kind, id),
  })
  useQueryErrorToast(detail.error)

  const [draft, setDraft] = useState<Record<string, unknown>>({})

  useEffect(() => {
    if (detail.data) setDraft({ ...detail.data })
  }, [detail.data])

  const save = useMutation({
    mutationFn: () => updateRecord(kind, id, draft),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: crmKeys.all })
      toast.success(`${config.title} saved`)
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : "Could not save")
    },
  })

  const deactivate = useMutation({
    mutationFn: () => deactivateRecord(kind, id),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: crmKeys.all })
      toast.success(`${config.title} deactivated`)
      void navigate(browseRoute(kind))
    },
  })

  const convert = useMutation({
    mutationFn: () => convertLead(id),
    onSuccess: async (result) => {
      await queryClient.invalidateQueries({ queryKey: crmKeys.all })
      toast.success("Lead converted")
      void navigate({
        to: "/accounts/$accountId",
        params: { accountId: result.accountId },
      })
    },
    onError: (error) => {
      toast.error(
        error instanceof Error ? error.message : "Could not convert lead"
      )
    },
  })

  const createQuote = useMutation({
    mutationFn: async () => {
      const payload = await createOpportunityQuote(id)
      const created = await createQuoteFromPayload(payload.quoteCreate)
      await linkOpportunityQuote(id, created.quote.id)
      return created.quote.id
    },
    onSuccess: async (quoteId) => {
      await queryClient.invalidateQueries({ queryKey: crmKeys.all })
      toast.success("Quote created")
      window.location.assign(`/quotes/${quoteId}`)
    },
    onError: (error) => {
      toast.error(
        error instanceof Error ? error.message : "Could not create quote"
      )
    },
  })

  const receive = useMutation({
    mutationFn: (buyAmount: string) => receiveRateRequest(id, { buyAmount }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: crmKeys.all })
      toast.success("Buy rate received")
    },
    onError: (error) => {
      toast.error(
        error instanceof Error ? error.message : "Could not receive rate"
      )
    },
  })

  const apply = useMutation({
    mutationFn: (quoteId: string) => applyRateRequest(id, quoteId),
    onSuccess: async (result) => {
      await queryClient.invalidateQueries({ queryKey: crmKeys.all })
      toast.success("Rate applied")
      if (result.request.quoteId) {
        window.location.assign(`/quotes/${result.request.quoteId}`)
      }
    },
    onError: (error) => {
      toast.error(
        error instanceof Error ? error.message : "Could not apply rate"
      )
    },
  })

  function patch(key: string, value: unknown) {
    setDraft((prev) => ({ ...prev, [key]: value }))
  }

  function patchDetails(key: string, value: unknown) {
    setDraft((prev) => ({
      ...prev,
      details: {
        ...(prev.details as Record<string, unknown> | undefined),
        [key]: value,
      },
    }))
  }

  return {
    config,
    record: detail.data,
    loading: detail.isLoading,
    draft,
    patch,
    patchDetails,
    saving: save.isPending,
    save: () => save.mutate(),
    deactivate: () => deactivate.mutate(),
    convert: () => convert.mutate(),
    converting: convert.isPending,
    createQuote: () => createQuote.mutate(),
    creatingQuote: createQuote.isPending,
    receive: (buyAmount: string) => receive.mutate(buyAmount),
    receiving: receive.isPending,
    apply: (quoteId: string) => apply.mutate(quoteId),
    applying: apply.isPending,
  }
}
