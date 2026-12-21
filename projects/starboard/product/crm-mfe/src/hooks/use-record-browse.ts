import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useNavigate } from "@tanstack/react-router"
import {
  toast,
  useDebouncedValue,
  useQueryErrorToast,
} from "@workspace/shell-kit"
import { useState } from "react"

import { crmKeys } from "@/lib/crm-query-keys"
import {
  CRM_BROWSE,
  detailRoute,
  type CrmBrowseKind,
} from "@/lib/object-config"
import { createRecord, deactivateRecord, listRecords } from "@/lib/record-api"

const SEARCH_DELAY_MS = 200

export function useRecordBrowse(kind: CrmBrowseKind) {
  const config = CRM_BROWSE[kind]
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [query, setQuery] = useState("")
  const [status, setStatus] = useState("all")
  const [role, setRole] = useState("all")
  const [createOpen, setCreateOpen] = useState(false)
  const debounced = useDebouncedValue(query.trim(), SEARCH_DELAY_MS)

  const filters = {
    q: debounced || undefined,
    status: status === "all" ? undefined : status,
    role: kind === "account" && role !== "all" ? role : undefined,
  }

  const list = useQuery({
    queryKey: crmKeys.list(kind, filters),
    queryFn: () => listRecords(kind, filters),
  })
  useQueryErrorToast(list.error)

  const create = useMutation({
    mutationFn: (input: Record<string, unknown>) => createRecord(kind, input),
    onSuccess: async (record) => {
      await queryClient.invalidateQueries({ queryKey: crmKeys.all })
      setCreateOpen(false)
      toast.success(`${config.title} created`)
      void navigate(detailRoute(kind, record.id))
    },
    onError: (error) => {
      toast.error(
        error instanceof Error
          ? error.message
          : `Could not create ${config.title}`
      )
    },
  })

  const deactivate = useMutation({
    mutationFn: (id: string) => deactivateRecord(kind, id),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: crmKeys.all })
      toast.success(`${config.title} deactivated`)
    },
    onError: (error) => {
      toast.error(
        error instanceof Error
          ? error.message
          : `Could not deactivate ${config.title}`
      )
    },
  })

  const items = list.data ?? []
  const filtered = Boolean(debounced) || status !== "all" || role !== "all"

  return {
    config,
    query,
    setQuery,
    status,
    setStatus,
    role,
    setRole,
    createOpen,
    setCreateOpen,
    items,
    loading: list.isLoading,
    creating: create.isPending,
    emptyTitle: filtered
      ? `No matching ${config.plural.toLowerCase()}`
      : config.emptyTitle,
    emptyDescription: filtered
      ? "Clear filters or try a different search."
      : config.emptyDescription,
    createRecord: (input: Record<string, unknown>) => create.mutate(input),
    deactivateRecord: (id: string) => deactivate.mutate(id),
    openRecord: (id: string) => {
      void navigate(detailRoute(kind, id))
    },
    clearFilters: () => {
      setQuery("")
      setStatus("all")
      setRole("all")
    },
  }
}
