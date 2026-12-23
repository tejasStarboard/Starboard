import type { ContainerLoad } from "@/quote/containers"
import { containerTypeLabel } from "@/quote/containers"
import type {
  FclDeadline,
  FclPlace,
  FclRateOffer,
  FclResolvedPlace,
  FclRouteLeg,
} from "@/rates/fcl/types"
import { oneOfferTotal, readOneCharges } from "@/rates/one/parse-charges"
import { asArray, asNumber, asRecord, asString } from "@/rates/read"

export type OneParsedOffer = {
  offer: FclRateOffer
  yard: {
    origin: string | null
    destination: string | null
  }
  effectiveDateTime: string | null
  serviceScope: string | null
}

export function parseOneSailings(
  payload: unknown,
  containers: ContainerLoad[],
  route: { origin: FclResolvedPlace; destination: FclResolvedPlace },
  etd: string
): OneParsedOffer[] {
  return asArray(asRecord(payload)?.data).flatMap((item, index) => {
    const sailing = asRecord(item)
    if (!sailing) {
      return []
    }
    const parsed = parseSailing(sailing, index, containers, route)
    const day = parsed.offer.dates.departure?.slice(0, 10) ?? null
    if (day && day < etd) {
      return []
    }
    return [parsed]
  })
}

function parseSailing(
  sailing: Record<string, unknown>,
  index: number,
  containers: ContainerLoad[],
  route: { origin: FclResolvedPlace; destination: FclResolvedPlace }
): OneParsedOffer {
  const freight = asRecord(asArray(sailing.freightInfos)[0])
  const status = asString(freight?.status)
  const available = status === "Available"
  const total = oneOfferTotal(sailing)
  const priced = available && total !== null
  const origin = placeFromFreight(freight, "origin", route.origin)
  const destination = placeFromFreight(
    freight,
    "destination",
    route.destination
  )
  const firstLeg = asRecord(asArray(freight?.departures)[0])
  const departure =
    asString(firstLeg?.departureDateEstimated) ??
    asString(sailing.departureDateEstimated)
  const arrival =
    asString(asRecord(freight?.arrival)?.arrivalDateEstimated) ??
    asString(sailing.arrivalDateEstimated)
  const durationDays = asNumber(freight?.duration)
  const transitHours = asNumber(
    asRecord(asArray(freight?.departures)[0])?.transitTimeInHrs
  )
  const deadlines = readDeadlines(freight)
  const legs = readLegs(freight, origin, destination, deadlines)
  const offerId =
    asString(freight?.spotRateOfferingId) ??
    `one-${asString(sailing.departureDateEstimated) ?? index}`

  const offer: FclRateOffer = {
    carrierId: "one",
    carrierName: "ONE",
    offerId,
    productName: asString(freight?.serviceName) ?? "ONE Quote",
    status: priced ? "priced" : "unavailable",
    unavailableReason: priced ? null : (status ?? "No space"),
    route: {
      origin,
      destination,
      viaPorts: viaPortsFromLegs(legs),
      legs,
    },
    dates: {
      departure,
      arrival: priced ? arrival : null,
      transitMinutes: priced
        ? transitHours !== null
          ? transitHours * 60
          : durationDays !== null
            ? durationDays * 24 * 60
            : null
        : null,
      deadlines,
    },
    vessel: {
      name: asString(freight?.transportName),
      voyageNumber: asString(freight?.conveyanceNumber),
      serviceCode: asString(freight?.serviceCode),
      imoNumber: null,
      flagCode: null,
    },
    containers: containers.map((container) => ({
      type: container.containerType,
      label: containerTypeLabel(container.containerType),
      qty: container.qty,
    })),
    charges: {
      currency: "USD",
      total: priced ? total : null,
      lines: priced && freight ? readOneCharges(freight) : [],
    },
    spotFees: [],
    freeDays: [],
  }

  return {
    offer,
    yard: {
      origin: asString(firstLeg?.departureYardCode),
      destination: asString(firstLeg?.arrivalYardCode),
    },
    effectiveDateTime:
      asString(freight?.cyCutoff) ?? asString(freight?.portCutoff),
    serviceScope: asString(freight?.serviceScope),
  }
}

function placeFromFreight(
  freight: Record<string, unknown> | null,
  bound: "origin" | "destination",
  fallback: FclResolvedPlace
): FclPlace {
  const code =
    bound === "origin"
      ? asString(freight?.originVVDLocationCode)
      : asString(freight?.destinationVVDLocationCode)
  const name =
    bound === "origin"
      ? asString(freight?.originVVDName)
      : asString(freight?.destinationVVDName)
  return {
    code: code ?? fallback.code,
    name: name ?? fallback.name,
    terminal: null,
    countryCode: fallback.countryCode,
    date: null,
    time: null,
  }
}

function readDeadlines(freight: Record<string, unknown> | null): FclDeadline[] {
  if (!freight) {
    return []
  }
  return (
    [
      ["Doc cutoff", asString(freight.docCutoff), "doc"],
      ["VGM cutoff", asString(freight.vgmCutoff), "vgm"],
      ["CY cutoff", asString(freight.cyCutoff), "cy"],
      ["Port cutoff", asString(freight.portCutoff), "port"],
    ] as const
  ).flatMap(([name, at, key]) => (at ? [{ name, at, key }] : []))
}

function readLegs(
  freight: Record<string, unknown> | null,
  origin: FclPlace,
  destination: FclPlace,
  deadlines: FclDeadline[]
): FclRouteLeg[] {
  const departures = asArray(freight?.departures)
  if (departures.length === 0) {
    return [
      {
        from: origin,
        to: destination,
        vesselName: asString(freight?.transportName),
        voyageNumber: asString(freight?.conveyanceNumber),
        serviceCode: asString(freight?.serviceCode),
        transportMode: "Ocean Vessel",
        deadlines,
      },
    ]
  }

  return departures.flatMap((item) => {
    const leg = asRecord(item)
    if (!leg) {
      return []
    }
    return [
      {
        from: {
          code: asString(leg.departureLoc) ?? origin.code,
          name: asString(leg.departureTerminal) ?? origin.name,
          terminal: asString(leg.departureTerminal),
          countryCode: origin.countryCode,
          date: asString(leg.departureDateEstimated),
          time: null,
        },
        to: {
          code: asString(leg.arrivalLoc) ?? destination.code,
          name: asString(leg.arrivalTerminal) ?? destination.name,
          terminal: asString(leg.arrivalTerminal),
          countryCode: destination.countryCode,
          date: asString(leg.arrivalDateEstimated),
          time: null,
        },
        vesselName: asString(leg.transportName),
        voyageNumber: asString(leg.conveyanceNumber),
        serviceCode: asString(leg.serviceCode),
        transportMode: asString(leg.transportType),
        deadlines,
      },
    ]
  })
}

function viaPortsFromLegs(legs: FclRouteLeg[]): FclPlace[] {
  if (legs.length <= 1) {
    return []
  }
  return legs.slice(0, -1).map((leg) => leg.to)
}
