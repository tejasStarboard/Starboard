import type { FclDeadline, FclPlace, FclRouteLeg } from "@/rates/fcl/types"
import { parseOoclStamp } from "@/rates/oocl/dates"
import { asArray, asRecord, asString } from "@/rates/read"

const EMPTY_PLACE: FclPlace = {
  code: null,
  name: "Unknown",
  terminal: null,
  countryCode: null,
  date: null,
  time: null,
}

export function readOoclRoute(
  product: Record<string, unknown>,
  fallback: { origin: FclPlace; destination: FclPlace }
): {
  origin: FclPlace
  destination: FclPlace
  viaPorts: FclPlace[]
  legs: FclRouteLeg[]
  deadlines: FclDeadline[]
} {
  const stops = asArray(product.shipRouteData).flatMap((item) => {
    const record = asRecord(item)
    return record ? [record] : []
  })

  const originStop = stops.find((stop) => asString(stop.type) === "por")
  const polStop = stops.find((stop) => asString(stop.type) === "pol")
  const podStop = stops.find((stop) => asString(stop.type) === "pod")
  const destStop = stops.find((stop) => asString(stop.type) === "fnd")

  const origin = placeFromStop(
    originStop ?? polStop,
    fallback.origin,
    product.etd
  )
  const destination = placeFromStop(
    destStop ?? podStop,
    fallback.destination,
    product.eta
  )
  const viaPorts = asArray(product.vias).flatMap((item) => {
    const record = asRecord(item)
    const name = asString(record?.name) ?? asString(record?.title)
    if (!name) {
      return []
    }
    return [
      {
        code: asString(record?.code) ?? asString(record?.unlocode),
        name,
        terminal: asString(record?.facilityName),
        countryCode: null,
        date: null,
        time: null,
      },
    ]
  })

  const vessel = vesselFromProduct(product, polStop)
  const legs: FclRouteLeg[] =
    polStop || podStop
      ? [
          {
            from: placeFromStop(polStop, origin, product.etd),
            to: placeFromStop(podStop, destination, product.eta),
            vesselName: vessel.name,
            voyageNumber: vessel.voyageNumber,
            serviceCode: vessel.serviceCode,
            transportMode: "Ocean",
            deadlines: [],
          },
        ]
      : []

  return {
    origin: {
      ...origin,
      terminal:
        facilityName(polStop) ?? facilityName(originStop) ?? origin.terminal,
    },
    destination: {
      ...destination,
      terminal:
        facilityName(podStop) ?? facilityName(destStop) ?? destination.terminal,
    },
    viaPorts,
    legs,
    deadlines: readDeadlines(product, originStop),
  }
}

export function vesselFromProduct(
  product: Record<string, unknown>,
  polStop?: Record<string, unknown> | null
): {
  name: string | null
  voyageNumber: string | null
  serviceCode: string | null
} {
  const vesselStop = asArray(polStop?.vessel)[0]
  const vesselName = asString(asRecord(vesselStop)?.name)
  const serviceFromStop = asString(asRecord(vesselStop)?.serviceCode)
  const svvd = asString(product.svvd)
  if (vesselName) {
    return splitVessel(vesselName, serviceFromStop)
  }
  if (!svvd) {
    return { name: null, voyageNumber: null, serviceCode: null }
  }

  const parts = svvd.split(/\s+/)
  const serviceCode = parts[0] ?? null
  const voyageNumber = parts.length >= 2 ? (parts.at(-2) ?? null) : null
  const name = parts.slice(1, -2).join(" ") || parts.slice(1).join(" ") || svvd
  return { name, voyageNumber, serviceCode }
}

function splitVessel(
  value: string,
  serviceCode: string | null
): {
  name: string | null
  voyageNumber: string | null
  serviceCode: string | null
} {
  const parts = value.split(/\s+/)
  if (parts.length >= 2) {
    return {
      name: parts.slice(0, -1).join(" "),
      voyageNumber: parts.at(-1) ?? null,
      serviceCode,
    }
  }
  return { name: value, voyageNumber: null, serviceCode }
}

function placeFromStop(
  stop: Record<string, unknown> | undefined,
  fallback: FclPlace,
  stampValue: unknown
): FclPlace {
  const stamp = parseOoclStamp(asString(stampValue) ?? asString(stop?.time))
  const [date, time] = stamp?.split(" ") ?? [null, null]
  const title = asString(stop?.title)
  return {
    code: fallback.code,
    name: cityName(title) ?? fallback.name,
    terminal: facilityName(stop) ?? fallback.terminal,
    countryCode: fallback.countryCode,
    date: date ?? fallback.date,
    time: time ?? fallback.time,
  }
}

function cityName(title: string | null): string | null {
  if (!title) {
    return null
  }
  return title.split(" - ")[0]?.trim() || title
}

function facilityName(
  stop: Record<string, unknown> | undefined
): string | null {
  return asString(asRecord(stop?.facility)?.name)
}

function readDeadlines(
  product: Record<string, unknown>,
  originStop: Record<string, unknown> | undefined
): FclDeadline[] {
  const deadlines: FclDeadline[] = []
  const cy = parseOoclStamp(
    asString(product.cargoCutoffLocalTime) ?? asString(originStop?.time)
  )
  if (cy) {
    deadlines.push({ name: "CY cutoff", at: cy, key: "CY" })
  }
  const si = parseOoclStamp(asString(originStop?.siCutoffTime))
  if (si) {
    deadlines.push({ name: "SI cutoff", at: si, key: "SI" })
  }
  return deadlines
}

export function fallbackPlace(
  name: string,
  code: string,
  countryCode: string
): FclPlace {
  return {
    ...EMPTY_PLACE,
    name,
    code,
    countryCode,
  }
}
