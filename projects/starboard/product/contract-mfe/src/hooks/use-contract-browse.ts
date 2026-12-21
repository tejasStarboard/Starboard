import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useNavigate } from "@tanstack/react-router"
import {
  toast,
  useDebouncedValue,
  useQueryErrorToast,
} from "@workspace/shell-kit"
import { useState } from "react"

import { catalogKeys, type ContractListFilters } from "@/lib/catalog-query-keys"
import {
  createContract,
  deleteContract,
  listContracts,
  updateContract,
} from "@/lib/catalog-api"
import {
  contractCreatePayload,
  emptyContractCreateDraft,
  type ContractCreateDraft,
} from "@/lib/contract-create"

const SEARCH_DELAY_MS = 200

function listParams(filters: ContractListFilters) {
  return {
    q: filters.q,
    mode: filters.mode === "all" ? undefined : filters.mode,
    status: filters.status === "all" ? undefined : filters.status,
    carrier: filters.carrier,
  }
}

export function useContractBrowse() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [query, setQuery] = useState("")
  const [mode, setMode] = useState("all")
  const [status, setStatus] = useState("all")
  const [carrier, setCarrier] = useState("")
  const [advancedOpen, setAdvancedOpen] = useState(false)
  const [createOpen, setCreateOpen] = useState(false)
  const [createDraft, setCreateDraft] = useState(emptyContractCreateDraft)
  const debouncedQuery = useDebouncedValue(query, SEARCH_DELAY_MS)
  const debouncedCarrier = useDebouncedValue(carrier, SEARCH_DELAY_MS)

  const filters: ContractListFilters = {
    q: debouncedQuery,
    mode,
    status,
    carrier: debouncedCarrier,
  }

  const contractsQuery = useQuery({
    queryKey: catalogKeys.contractList(filters),
    queryFn: () => listContracts(listParams(filters)),
  })
  useQueryErrorToast(contractsQuery.error)

  const invalidate = () =>
    queryClient.invalidateQueries({ queryKey: catalogKeys.contracts() })

  const create = useMutation({
    mutationFn: () => createContract(contractCreatePayload(createDraft)),
    onSuccess: (item) => {
      setCreateOpen(false)
      setCreateDraft(emptyContractCreateDraft())
      void invalidate()
      void navigate({
        to: "/$contractId",
        params: { contractId: item.id },
      })
    },
    onError: (err: Error) => toast.error(err.message),
  })

  const remove = useMutation({
    mutationFn: deleteContract,
    onSuccess: () => void invalidate(),
    onError: (err: Error) => toast.error(err.message),
  })

  const setActive = useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) =>
      updateContract(id, { isActive }),
    onSuccess: (item) => {
      toast.success(
        item.isActive ? "Contract activated" : "Contract deactivated"
      )
      void invalidate()
      void queryClient.invalidateQueries({ queryKey: catalogKeys.rates() })
    },
    onError: (err: Error) => toast.error(err.message),
  })

  const items = contractsQuery.data ?? []
  const activeFilterCount = [
    query.trim(),
    carrier.trim(),
    mode !== "all",
    status !== "all",
  ].filter(Boolean).length
  const hasFilters = activeFilterCount > 0

  function openContract(id: string) {
    void navigate({
      to: "/$contractId",
      params: { contractId: id },
    })
  }

  function openCreate() {
    setCreateDraft(emptyContractCreateDraft())
    setCreateOpen(true)
  }

  function patchCreateDraft(patch: Partial<ContractCreateDraft>) {
    setCreateDraft((current) => ({ ...current, ...patch }))
  }

  function clearFilters() {
    setQuery("")
    setCarrier("")
    setMode("all")
    setStatus("all")
  }

  return {
    query,
    setQuery,
    mode,
    setMode,
    status,
    setStatus,
    carrier,
    setCarrier,
    advancedOpen,
    setAdvancedOpen,
    activeFilterCount,
    clearFilters,
    items,
    loading: contractsQuery.isLoading,
    createOpen,
    setCreateOpen,
    createDraft,
    patchCreateDraft,
    openCreate,
    creating: create.isPending,
    createContract: () => create.mutate(),
    deleteContract: (id: string) => remove.mutate(id),
    setContractActive: (id: string, isActive: boolean) =>
      setActive.mutate({ id, isActive }),
    openContract,
    emptyTitle: hasFilters ? "No matching contracts" : "No contracts yet",
    emptyDescription: hasFilters
      ? "Try a different name, carrier, mode, or status."
      : "Create a contract to store lane rates for quoting.",
  }
}
