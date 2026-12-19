import { useState } from "react"

import {
  createEmptyLane,
  type LaneDraftValues,
} from "@/lib/quote-form-schema"
import type { QuoteListMode } from "@workspace/quotes"

type LaneForm = {
  state: { values: { lanes: LaneDraftValues[] } }
  setFieldValue: (name: "lanes", value: LaneDraftValues[]) => void
}

export function useSelectedLane(form: LaneForm, initialKey: string) {
  const [selectedLaneKey, setSelectedLaneKey] = useState(initialKey)
  const lanes = form.state.values.lanes
  const selectedKey =
    lanes.find((lane) => lane.key === selectedLaneKey)?.key ??
    lanes[0]?.key ??
    ""

  function addLane(serviceType: QuoteListMode = "fcl") {
    const lane = createEmptyLane(serviceType)
    form.setFieldValue("lanes", [...form.state.values.lanes, lane])
    setSelectedLaneKey(lane.key)
  }

  function copyLane(key: string) {
    const current = form.state.values.lanes
    const index = current.findIndex((lane) => lane.key === key)
    const source = current[index]
    if (!source || index < 0) return
    const clone: LaneDraftValues = {
      ...structuredClone(source),
      key: crypto.randomUUID(),
      cargos: source.cargos.map((cargo) => ({
        ...cargo,
        id: crypto.randomUUID(),
      })),
    }
    form.setFieldValue("lanes", [
      ...current.slice(0, index + 1),
      clone,
      ...current.slice(index + 1),
    ])
    setSelectedLaneKey(clone.key)
  }

  function removeLane(key: string) {
    const current = form.state.values.lanes
    if (current.length <= 1) return
    const index = current.findIndex((lane) => lane.key === key)
    if (index < 0) return
    const next = current.filter((lane) => lane.key !== key)
    form.setFieldValue("lanes", next)
    if (selectedLaneKey === key) {
      const fallback = next[Math.min(index, next.length - 1)]
      setSelectedLaneKey(fallback?.key ?? "")
    }
  }

  function updateLane(next: LaneDraftValues) {
    form.setFieldValue(
      "lanes",
      form.state.values.lanes.map((lane) =>
        lane.key === next.key ? next : lane
      )
    )
  }

  return {
    selectedLaneKey: selectedKey,
    setSelectedLaneKey,
    addLane,
    copyLane,
    removeLane,
    updateLane,
  }
}
