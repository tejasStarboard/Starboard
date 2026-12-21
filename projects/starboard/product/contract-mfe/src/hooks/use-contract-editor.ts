import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useNavigate } from "@tanstack/react-router"
import {
  emptyFreightContractRate,
  readFreightRateContractDetails,
  type CatalogItemRecord,
  type CatalogStatus,
  type FreightContractRate,
  type FreightRateContractDetails,
} from "@workspace/contract"
import { toast, useQueryErrorToast } from "@workspace/shell-kit"
import { useState } from "react"

import { catalogKeys } from "@/lib/catalog-query-keys"
import { dateInput } from "@/lib/browse-format"
import { getContract, updateContract } from "@/lib/catalog-api"
import { replaceRate } from "@/lib/contract-rate"

export function useContractQuery(contractId: string) {
  const contractQuery = useQuery({
    queryKey: catalogKeys.contract(contractId),
    queryFn: () => getContract(contractId),
  })
  useQueryErrorToast(contractQuery.error)
  return contractQuery
}

export function useContractEditor(contract: CatalogItemRecord) {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [name, setName] = useState(contract.name)
  const [status, setStatus] = useState<CatalogStatus>(contract.status)
  const [isActive, setIsActive] = useState(contract.isActive)
  const [validFrom, setValidFrom] = useState(dateInput(contract.validFrom))
  const [validTo, setValidTo] = useState(dateInput(contract.validTo))
  const [details, setDetails] = useState<FreightRateContractDetails>(() =>
    readFreightRateContractDetails(contract.details)
  )
  const [selectedRateId, setSelectedRateId] = useState<string | null>(
    details.rates[0]?.id ?? null
  )

  const save = useMutation({
    mutationFn: () =>
      updateContract(contract.id, {
        name,
        status,
        isActive,
        validFrom: validFrom || null,
        validTo: validTo || null,
        details,
      }),
    onSuccess: () => {
      toast.success("Contract saved")
      void queryClient.invalidateQueries({
        queryKey: catalogKeys.contract(contract.id),
      })
      void queryClient.invalidateQueries({
        queryKey: [...catalogKeys.contract(contract.id), "lanes"],
      })
      void queryClient.invalidateQueries({ queryKey: catalogKeys.contracts() })
      void queryClient.invalidateQueries({ queryKey: catalogKeys.rates() })
    },
    onError: (err: Error) => toast.error(err.message),
  })

  const selectedRate =
    details.rates.find((rate) => rate.id === selectedRateId) ?? null

  function patchDetails(patch: Partial<FreightRateContractDetails>) {
    setDetails((current) => ({ ...current, ...patch }))
  }

  function addLane() {
    const next = emptyFreightContractRate()
    const stamped = {
      ...next,
      equipment: next.equipment.map((row) => ({
        ...row,
        currency: details.currency,
      })),
    }
    setDetails((current) => ({
      ...current,
      rates: [...current.rates, stamped],
    }))
    setSelectedRateId(stamped.id)
    return stamped
  }

  function updateRate(next: FreightContractRate) {
    setDetails((current) => replaceRate(current, next))
  }

  function setRateActive(rateId: string, isActive: boolean) {
    const rate = details.rates.find((item) => item.id === rateId)
    if (!rate) return
    updateRate({ ...rate, isActive })
  }

  function deleteRate(rateId: string) {
    deleteRates([rateId])
  }

  function setRatesActive(rateIds: string[], nextActive: boolean) {
    const ids = new Set(rateIds)
    setDetails((current) => ({
      ...current,
      rates: current.rates.map((rate) =>
        ids.has(rate.id) ? { ...rate, isActive: nextActive } : rate
      ),
    }))
  }

  function deleteRates(rateIds: string[]) {
    const ids = new Set(rateIds)
    setDetails((current) => ({
      ...current,
      rates: current.rates.filter((item) => !ids.has(item.id)),
    }))
    setSelectedRateId((selected) => {
      if (!selected || !ids.has(selected)) return selected
      const remaining = details.rates.filter((item) => !ids.has(item.id))
      return remaining[0]?.id ?? null
    })
  }

  function goBack() {
    void navigate({ to: "/" })
  }

  return {
    name,
    setName,
    status,
    setStatus,
    isActive,
    setIsActive,
    validFrom,
    setValidFrom,
    validTo,
    setValidTo,
    details,
    patchDetails,
    selectedRateId,
    setSelectedRateId,
    selectedRate,
    addLane,
    updateRate,
    setRateActive,
    setRatesActive,
    deleteRate,
    deleteRates,
    save,
    goBack,
  }
}
