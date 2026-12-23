import { useSyncExternalStore } from "react"

import { type FreightMode } from "@/carriers/modes"

let mode: FreightMode = "fcl"
const listeners = new Set<() => void>()

function emit() {
  for (const listener of listeners) {
    listener()
  }
}

export function getFreightMode(): FreightMode {
  return mode
}

export function setFreightMode(next: FreightMode) {
  if (mode === next) {
    return
  }
  mode = next
  emit()
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function useFreightMode(): [FreightMode, (next: FreightMode) => void] {
  const current = useSyncExternalStore(
    subscribe,
    getFreightMode,
    getFreightMode
  )
  return [current, setFreightMode]
}
