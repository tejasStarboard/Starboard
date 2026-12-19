import {
  isP2pServiceType,
  type FreightLaneMode,
  type QuoteListMode,
} from "@workspace/quotes"

import { createEmptyCargoItem } from "@/lib/freight/cargo"
import type { LaneDraftValues } from "@/lib/quote-form-schema"

export type LaneRouteKind = "ocean" | "air" | "trucking"
export type LaneLoadKind = "fcl" | "lcl" | "air" | "trucking"

export function laneRouteKind(mode: string | null | undefined): LaneRouteKind {
  if (mode === "air") return "air"
  if (isP2pServiceType(mode)) return "trucking"
  return "ocean"
}

export function laneLoadKind(mode: string | null | undefined): LaneLoadKind {
  if (mode === "fcl") return "fcl"
  if (mode === "air") return "air"
  if (isP2pServiceType(mode)) return "trucking"
  return "lcl"
}

export function laneSupportsVia(mode: string | null | undefined): boolean {
  return laneRouteKind(mode) === "ocean"
}

function emptyLane(
  serviceType: QuoteListMode = "fcl",
  overrides: Partial<LaneDraftValues> = {}
): LaneDraftValues {
  return {
    key: crypto.randomUUID(),
    primaryServiceType: serviceType,
    origin: "",
    originVia: "",
    destination: "",
    destinationVia: "",
    containers: [{ containerType: "40HC", qty: 1, weightKg: "" }],
    cargos: [createEmptyCargoItem()],
    freightBuy: "0",
    freightSell: "0",
    inScope: true,
    ...overrides,
  }
}

/** Defaults match Starboard QGS mode-enter cargo seeds. */
export function createEmptyLane(
  serviceType: QuoteListMode = "fcl"
): LaneDraftValues {
  if (serviceType === "fcl") {
    return emptyLane(serviceType)
  }
  if (isP2pServiceType(serviceType)) {
    return emptyLane(serviceType, {
      containers: [],
      cargos: [createEmptyCargoItem({ cargoType: "pallet", pieces: "1" })],
    })
  }
  if (serviceType === "air") {
    return emptyLane(serviceType, {
      containers: [],
      cargos: [
        createEmptyCargoItem({
          cargoType: "weight",
          pieces: "1",
          weightKg: "100",
          volumeCbm: "1",
        }),
      ],
    })
  }
  return emptyLane(serviceType, {
    containers: [],
    cargos: [createEmptyCargoItem({ cargoType: "weight", pieces: "1" })],
  })
}

export function laneAfterModeChange(
  lane: LaneDraftValues,
  value: FreightLaneMode | QuoteListMode
): LaneDraftValues {
  const blank = createEmptyLane(value)
  const nextRoute = laneRouteKind(value)
  return {
    ...lane,
    primaryServiceType: value,
    containers: blank.containers,
    cargos: blank.cargos,
    originVia: nextRoute === "ocean" ? lane.originVia : "",
    destinationVia: nextRoute === "ocean" ? lane.destinationVia : "",
  }
}

export function laneTabLabel(lane: LaneDraftValues): string {
  const origin = lane.origin.trim() || "Origin"
  const destination = lane.destination.trim() || "Destination"
  if (!lane.origin.trim() && !lane.destination.trim()) return "New lane"
  return `${origin} → ${destination}`
}

export { emptyLane }
