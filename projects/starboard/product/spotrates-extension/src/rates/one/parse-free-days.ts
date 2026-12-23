import type { FclFreeTime } from "@/rates/fcl/types"
import { asNumber, asRecord } from "@/rates/read"

export function readOneFreeDays(
  payload: unknown,
  places: { origin: string; destination: string }
): FclFreeTime[] {
  const root = asRecord(asRecord(payload)?.data) ?? asRecord(payload)
  if (!root) {
    return []
  }

  return [
    ...readBound(root.origin, "origin", places.origin),
    ...readBound(root.destination, "destination", places.destination),
  ]
}

function readBound(
  value: unknown,
  bound: "origin" | "destination",
  placeName: string
): FclFreeTime[] {
  const record = asRecord(value)
  if (!record) {
    return []
  }

  const demurrage = asNumber(asRecord(record.demurrage)?.ftDys)
  const detention = asNumber(asRecord(record.detention)?.ftDys)
  if (demurrage !== null && detention !== null && demurrage === detention) {
    return [freeTime(bound, placeName, "Combined DEM & DET", demurrage)]
  }

  return [
    ...(demurrage !== null
      ? [freeTime(bound, placeName, "Demurrage", demurrage)]
      : []),
    ...(detention !== null
      ? [freeTime(bound, placeName, "Detention", detention)]
      : []),
  ]
}

function freeTime(
  bound: "origin" | "destination",
  placeName: string,
  kind: string,
  days: number
): FclFreeTime {
  return {
    bound,
    placeName,
    kind,
    days,
    extraDays: null,
    startEvent: null,
    containerType: null,
  }
}
