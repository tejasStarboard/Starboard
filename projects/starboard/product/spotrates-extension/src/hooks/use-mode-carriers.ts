import { useMemo } from "react"

import { carriersForMode } from "@/carriers/catalog"
import { useFreightMode } from "@/carriers/mode-store"
import type { CarrierSession } from "@/carriers/use-carrier-sessions"

export function useModeCarriers(carriers: readonly CarrierSession[]) {
  const [mode, setMode] = useFreightMode()
  const modeCarriers = useMemo(() => carriersForMode(mode), [mode])
  const modeCarrierIds = useMemo(
    () => new Set(modeCarriers.map((carrier) => carrier.id)),
    [modeCarriers]
  )
  const visibleCarriers = useMemo(
    () => carriers.filter((carrier) => modeCarrierIds.has(carrier.id)),
    [carriers, modeCarrierIds]
  )
  const signedInIds = useMemo(
    () =>
      visibleCarriers
        .filter((carrier) => carrier.status === "signed_in")
        .map((carrier) => carrier.id),
    [visibleCarriers]
  )

  return {
    mode,
    setMode,
    modeCarriers,
    visibleCarriers,
    signedInIds,
  }
}
