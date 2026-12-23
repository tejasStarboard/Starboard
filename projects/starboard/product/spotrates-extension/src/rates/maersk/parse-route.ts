import type { FclDeadline, FclPlace, FclRouteLeg } from "@/rates/fcl/types"
import { asArray, asRecord, asString } from "@/rates/maersk/read"

const EMPTY_PLACE: FclPlace = {
  code: null,
  name: "Unknown",
  terminal: null,
  countryCode: null,
  date: null,
  time: null,
}

export function readMaerskPlace(value: unknown): FclPlace {
  const record = asRecord(value)
  if (!record) {
    return EMPTY_PLACE
  }

  return {
    code: asString(record.rkstCode),
    name: asString(record.cityName) ?? asString(record.siteName) ?? "Unknown",
    terminal: asString(record.siteName),
    countryCode: asString(record.countryCode),
    date: asString(record.date),
    time: asString(record.time),
  }
}

export function readMaerskDeadlines(value: unknown): FclDeadline[] {
  return asArray(value).flatMap((item) => {
    const record = asRecord(item)
    const at = asString(record?.deadline)
    if (!record || !at) {
      return []
    }
    return [
      {
        name: asString(record.name) ?? "Cutoff",
        at,
        key: asString(record.deadlineKey),
      },
    ]
  })
}

export function readMaerskLegs(
  schedule: Record<string, unknown> | null
): FclRouteLeg[] {
  return asArray(schedule?.scheduleDetails).flatMap((item) => {
    const record = asRecord(item)
    if (!record) {
      return []
    }
    const transport = asRecord(record.transport)
    const vessel = asRecord(transport?.vessel)
    return [
      {
        from: readMaerskPlace(record.fromLocation),
        to: readMaerskPlace(record.toLocation),
        vesselName: asString(vessel?.name),
        voyageNumber: asString(transport?.voyageNumber),
        serviceCode: asString(record.serviceCode),
        transportMode: asString(transport?.transportMode),
        deadlines: readMaerskDeadlines(record.deadlines),
      },
    ]
  })
}

export function viaPortsFromLegs(
  origin: FclPlace,
  destination: FclPlace,
  legs: FclRouteLeg[]
): FclPlace[] {
  const seen = new Set<string>()
  const ports: FclPlace[] = []

  for (const leg of legs) {
    for (const place of [leg.from, leg.to]) {
      if (isSamePort(place, origin) || isSamePort(place, destination)) {
        continue
      }
      const key = placeKey(place)
      if (seen.has(key)) {
        continue
      }
      seen.add(key)
      ports.push(place)
    }
  }

  return ports
}

export function collectDeadlines(legs: FclRouteLeg[]): FclDeadline[] {
  const seen = new Set<string>()
  const deadlines: FclDeadline[] = []
  for (const leg of legs) {
    for (const deadline of leg.deadlines) {
      const key = `${deadline.name}|${deadline.at}`
      if (seen.has(key)) {
        continue
      }
      seen.add(key)
      deadlines.push(deadline)
    }
  }
  return deadlines
}

function isSamePort(left: FclPlace, right: FclPlace): boolean {
  if (left.code && right.code && left.code === right.code) {
    return true
  }
  return (
    left.name === right.name &&
    (left.terminal ?? "") === (right.terminal ?? "") &&
    left.name !== "Unknown"
  )
}

function placeKey(place: FclPlace): string {
  return `${place.code ?? ""}|${place.name}|${place.terminal ?? ""}`
}
