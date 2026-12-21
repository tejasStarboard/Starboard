import { useQuery } from "@tanstack/react-query"
import { equipmentForModes, type FlattenedRateRow } from "@workspace/contract"
import { useDebouncedValue, useQueryErrorToast } from "@workspace/shell-kit"
import { useMemo, useState } from "react"

import { useCrmCarrierOptions } from "@/hooks/use-crm-company-options"
import { catalogKeys, type RateSearchFilters } from "@/lib/catalog-query-keys"
import { listRates } from "@/lib/catalog-api"

const SEARCH_DELAY_MS = 200

function keepAllowed(selected: string[], allowed: string[]) {
  if (allowed.length === 0) return []
  const allowedSet = new Set(allowed)
  return selected.filter((item) => allowedSet.has(item))
}

export function useRateSearch() {
  const [query, setQuery] = useState("")
  const [origin, setOrigin] = useState("")
  const [destination, setDestination] = useState("")
  const [modes, setModes] = useState<string[]>([])
  const [carriers, setCarriers] = useState<string[]>([])
  const [equipment, setEquipment] = useState<string[]>([])
  const [advancedOpen, setAdvancedOpen] = useState(false)
  const [selectedId, setSelectedId] = useState<string | null>(null)

  const debouncedQuery = useDebouncedValue(query, SEARCH_DELAY_MS)
  const debouncedOrigin = useDebouncedValue(origin, SEARCH_DELAY_MS)
  const debouncedDestination = useDebouncedValue(destination, SEARCH_DELAY_MS)

  const equipmentOptions = useMemo(() => equipmentForModes(modes), [modes])
  const crmCarriers = useCrmCarrierOptions(modes.length === 1 ? modes[0] : null)

  const filters: RateSearchFilters = {
    q: debouncedQuery,
    origin: debouncedOrigin,
    destination: debouncedDestination,
    modes,
    carriers,
    equipment,
  }

  const ratesQuery = useQuery({
    queryKey: catalogKeys.rateSearch(filters),
    queryFn: () => listRates(filters),
  })
  useQueryErrorToast(ratesQuery.error)

  const carrierOptions = useMemo(() => {
    const names = new Set(crmCarriers.options.map((item) => item.label))
    for (const row of ratesQuery.data ?? []) {
      if (row.carrierName?.trim()) names.add(row.carrierName.trim())
    }
    return [...names]
  }, [crmCarriers.options, ratesQuery.data])

  const activeFilterCount = [
    query.trim(),
    origin.trim(),
    destination.trim(),
    modes.length > 0,
    carriers.length > 0,
    equipment.length > 0,
  ].filter(Boolean).length

  const items = ratesQuery.data ?? []
  const selected = items.find((row) => row.id === selectedId) ?? null

  function selectRate(row: FlattenedRateRow) {
    setSelectedId((current) => (current === row.id ? null : row.id))
  }

  function changeModes(next: string[]) {
    setModes(next)
    setEquipment((current) => keepAllowed(current, equipmentForModes(next)))
  }

  function clearFilters() {
    setQuery("")
    setOrigin("")
    setDestination("")
    setModes([])
    setCarriers([])
    setEquipment([])
  }

  return {
    query,
    setQuery,
    origin,
    setOrigin,
    destination,
    setDestination,
    modes,
    setModes: changeModes,
    carriers,
    setCarriers,
    equipment,
    setEquipment,
    equipmentOptions,
    carrierOptions,
    advancedOpen,
    setAdvancedOpen,
    activeFilterCount,
    clearFilters,
    items,
    loading: ratesQuery.isLoading,
    selectedId: selected?.id ?? null,
    selected,
    selectRate,
    clearSelection: () => setSelectedId(null),
  }
}
