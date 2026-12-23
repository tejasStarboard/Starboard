import type { SpotSearch } from "@workspace/quotes/spot-link"

import { looksLikeLocationCode } from "@/lib/freight/lane-route-stops"
import { getGeodataLocation, searchGeodataLocations } from "@/lib/geodata-api"
import type { ResolvedViaPort } from "@/lib/spot-via-match"

export type SpotLane = {
  origin: string | null
  destination: string | null
  containers: ReadonlyArray<{
    containerType: string
    qty: number
    weightKg: string
  }>
}

/** The four lane stops a rate search and via match share. */
export type QuoteLaneRoute = {
  origin: string | null
  destination: string | null
  originVia: string | null
  destinationVia: string | null
}

/** Only what a search depends on, so two views of one lane compare equal. */
export function spotLaneOf(
  lane:
    | {
        origin?: string | null
        destination?: string | null
        containers?: SpotLane["containers"]
      }
    | undefined
): SpotLane {
  return {
    origin: lane?.origin?.trim() || null,
    destination: lane?.destination?.trim() || null,
    containers: (lane?.containers ?? []).map(
      ({ containerType, qty, weightKg }) => ({ containerType, qty, weightKg })
    ),
  }
}

/** Why the carriers can't be asked about a lane as it stands. */
export function spotBlockedReason(
  lane:
    | {
        primaryServiceType?: string
        origin?: string | null
        destination?: string | null
      }
    | undefined
): string | null {
  if ((lane?.primaryServiceType ?? "fcl") !== "fcl") {
    return "Live rates cover FCL only."
  }
  if (!lane?.origin?.trim() || !lane.destination?.trim()) {
    return "Add an origin and destination to search."
  }
  return null
}

export function spotLaneKey(lane: SpotLane): string {
  return JSON.stringify(spotLaneOf(lane))
}

/** Used when the lane has no weight; carriers ask for one. */
const DEFAULT_WEIGHT_KG = 10000

/** A lane holds a port code, or on older quotes the port's name. */
export async function portCode(value: string | null): Promise<string | null> {
  const text = value?.trim() ?? ""
  if (!text) return null
  if (looksLikeLocationCode(text)) {
    const found = await getGeodataLocation(text.toUpperCase())
    if (found) return found.code
  }
  const hits = await searchGeodataLocations(text, 5)
  const named = hits.find(
    (hit) => hit.name.toLowerCase() === text.toLowerCase()
  )
  return named?.code ?? null
}

/**
 * Looks up a via by carrier code and by name. The exact-name policy of
 * `portCode` stays; a miss keeps the code the carrier already gave.
 */
export async function resolveViaPort(
  name: string,
  code: string | null,
  lookUp: (value: string | null) => Promise<string | null> = portCode
): Promise<ResolvedViaPort> {
  const trimmedName = name.trim()
  const trimmedCode = code?.trim() || null
  const [fromCode, fromName] = await Promise.all([
    lookUp(trimmedCode),
    lookUp(trimmedName || null),
  ])
  return {
    name: trimmedName || trimmedCode || "",
    code: fromCode ?? fromName ?? trimmedCode,
  }
}

export function containerLoads(containers: SpotLane["containers"]) {
  const loads = new Map<string, SpotSearch["containers"][number]>()
  for (const container of containers) {
    const type = container.containerType.trim()
    if (!type || container.qty < 1) continue
    loads.set(type, {
      containerType: type,
      qty: (loads.get(type)?.qty ?? 0) + Math.round(container.qty),
      weightKg: Number(container.weightKg) || DEFAULT_WEIGHT_KG,
    })
  }
  return [...loads.values()]
}

/** The calendar day where the user is, as `YYYY-MM-DD`. */
export function isoDay(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, "0")
  const day = String(date.getDate()).padStart(2, "0")
  return `${date.getFullYear()}-${month}-${day}`
}

/** What to ask the carriers for, or what the lane is still missing. */
export async function buildSpotSearch(
  lane: SpotLane,
  /** Earliest departure wanted. */
  etd: string
): Promise<{ search: SpotSearch } | { problem: string }> {
  const containers = containerLoads(lane.containers)
  if (containers.length === 0) return { problem: "Add a container first." }

  const [originCode, destinationCode] = await Promise.all([
    portCode(lane.origin),
    portCode(lane.destination),
  ])
  if (!originCode) return { problem: "Choose an origin port from the list." }
  if (!destinationCode) {
    return { problem: "Choose a destination port from the list." }
  }

  return {
    search: { originCode, destinationCode, containers, etd },
  }
}
