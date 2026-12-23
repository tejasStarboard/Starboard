import { useMemo, useState } from "react"

import type { CarrierSession } from "@/carriers/use-carrier-sessions"

export function useCarrierList(carriers: readonly CarrierSession[]) {
  const [query, setQuery] = useState("")
  const [activeOnly, setActiveOnly] = useState(false)

  const visibleCarriers = useMemo(() => {
    const needle = query.trim().toLowerCase()

    return carriers.filter((carrier) => {
      if (activeOnly && carrier.status !== "signed_in") {
        return false
      }
      if (!needle) {
        return true
      }
      return carrier.name.toLowerCase().includes(needle)
    })
  }, [activeOnly, carriers, query])

  return {
    query,
    setQuery,
    activeOnly,
    setActiveOnly,
    visibleCarriers,
  }
}
