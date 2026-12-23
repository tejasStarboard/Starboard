import { laneRouteKind } from "@/lib/freight/lanes"
import type { LaneDraftValues } from "@/lib/quote-form-schema"

export type LaneRouteStop = {
  key: string
  role: string
  value: string
  end: boolean
}

function stop(
  key: string,
  role: string,
  value: string,
  end: boolean
): LaneRouteStop {
  return { key, role, value: value.trim(), end }
}

export function laneRouteStops(lane: LaneDraftValues): LaneRouteStop[] {
  const kind = laneRouteKind(lane.primaryServiceType)
  const originRole =
    kind === "air" ? "From" : kind === "trucking" ? "Pickup" : "Origin"
  const destinationRole =
    kind === "air" ? "To" : kind === "trucking" ? "Delivery" : "Destination"

  if (kind === "ocean") {
    return [
      stop("origin", originRole, lane.origin, true),
      stop("origin-via", "Origin via", lane.originVia, false),
      stop("destination-via", "Destination via", lane.destinationVia, false),
      stop("destination", destinationRole, lane.destination, true),
    ]
  }

  return [
    stop("origin", originRole, lane.origin, true),
    stop("destination", destinationRole, lane.destination, true),
  ]
}

export function looksLikeLocationCode(value: string): boolean {
  return /^[A-Za-z]{2}[A-Za-z0-9]{3}$/.test(value.trim())
}
