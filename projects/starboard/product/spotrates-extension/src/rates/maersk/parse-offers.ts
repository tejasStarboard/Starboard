import type { ContainerLoad } from "@/quote/containers"
import { containerTypeLabel } from "@/quote/containers"
import type {
  FclPlace,
  FclRateOffer,
  FclRateSearchResult,
  FclResolvedPlace,
} from "@/rates/fcl/types"
import { maerskContainerSpec } from "@/rates/maersk/containers"
import {
  offerContainersFromPrice,
  readMaerskCharges,
  readMaerskSpotFees,
} from "@/rates/maersk/parse-charges"
import { readMaerskFreeDays } from "@/rates/maersk/parse-free-days"
import {
  collectDeadlines,
  readMaerskLegs,
  readMaerskPlace,
  viaPortsFromLegs,
} from "@/rates/maersk/parse-route"
import {
  asArray,
  asBoolean,
  asNumber,
  asRecord,
  asString,
} from "@/rates/maersk/read"

const EMPTY_PLACE = {
  code: null,
  name: "Unknown",
  terminal: null,
  countryCode: null,
  date: null,
  time: null,
}

export function parseMaerskOffers(
  payload: unknown,
  containers: ContainerLoad[],
  route?: {
    origin: FclResolvedPlace
    destination: FclResolvedPlace
  }
): FclRateSearchResult {
  const root = asRecord(payload)
  const fallbackContainers = containers.map((container) => {
    const spec = maerskContainerSpec(container.containerType)
    return {
      type: container.containerType,
      label: spec.label || containerTypeLabel(container.containerType),
      qty: container.qty,
    }
  })
  const fallbackRoute = route
    ? {
        origin: placeFromQuery(route.origin),
        destination: placeFromQuery(route.destination),
      }
    : { origin: EMPTY_PLACE, destination: EMPTY_PLACE }

  const offers = asArray(root?.offers).map((item, index) =>
    parseOffer(item, index, fallbackContainers, fallbackRoute)
  )

  const nextWeekOffset = asNumber(root?.nextOffsetWeek)
  return {
    offers,
    loadMore: asBoolean(root?.loadMore),
    nextWeekOffset,
  }
}

function parseOffer(
  value: unknown,
  index: number,
  fallbackContainers: Array<{ type: string; label: string; qty: number }>,
  fallbackRoute: { origin: FclPlace; destination: FclPlace }
): FclRateOffer {
  const offer = asRecord(value)
  const product = asRecord(offer?.productOffer)
  const priced = asRecord(offer?.routeScheduleWithPrices)
  const schedule = asRecord(priced?.routeScheduleFull)
  const filtered = asRecord(offer?.offerFilteredReasons)

  if (!product || !priced || !schedule) {
    return unavailableOffer(filtered, index, fallbackContainers, fallbackRoute)
  }

  const origin = withTerminal(
    readMaerskPlace(schedule.fromLocation),
    readMaerskPlace(schedule.firstLoadPort)
  )
  const destination = withTerminal(
    readMaerskPlace(schedule.toLocation),
    readMaerskPlace(schedule.lastDischargePort)
  )
  const legs = readMaerskLegs(schedule)
  const vessel = asRecord(schedule.vessel)
  const price = asRecord(priced.price)
  const charges = readMaerskCharges(price)
  const deadlines = collectDeadlines(legs)
  const priceId = firstPriceId(price)

  return {
    carrierId: "maersk",
    carrierName: "Maersk",
    offerId:
      priceId ??
      asString(product.offerId) ??
      asString(priced.offerId) ??
      `maersk-${index}`,
    productName: asString(product.productName) ?? "Maersk Spot",
    status: "priced",
    unavailableReason: null,
    route: {
      origin,
      destination,
      viaPorts: viaPortsFromLegs(origin, destination, legs),
      legs,
    },
    dates: {
      departure: joinDateTime(origin.date, origin.time),
      arrival: joinDateTime(destination.date, destination.time),
      transitMinutes: asNumber(schedule.transitTime),
      deadlines,
    },
    vessel: {
      name: asString(vessel?.name),
      voyageNumber: asString(schedule.voyageNumber),
      serviceCode: legs[0]?.serviceCode ?? null,
      imoNumber: asString(vessel?.imoNumber),
      flagCode: asString(vessel?.flagCode),
    },
    containers: offerContainersFromPrice(price, fallbackContainers),
    charges,
    spotFees: readMaerskSpotFees(priced.penaltyFees),
    freeDays: readMaerskFreeDays(priced.importDnDConditions, destination.name),
  }
}

function unavailableOffer(
  filtered: Record<string, unknown> | null,
  index: number,
  containers: Array<{ type: string; label: string; qty: number }>,
  fallbackRoute: { origin: FclPlace; destination: FclPlace }
): FclRateOffer {
  const departure = asString(filtered?.departureDate)
  return {
    carrierId: "maersk",
    carrierName: "Maersk",
    offerId: `maersk-unavailable-${departure ?? index}`,
    productName: "Maersk Spot",
    status: "unavailable",
    unavailableReason: "No space",
    route: {
      origin: fallbackRoute.origin,
      destination: fallbackRoute.destination,
      viaPorts: [],
      legs: [],
    },
    dates: {
      departure,
      arrival: null,
      transitMinutes: null,
      deadlines: [],
    },
    vessel: {
      name: null,
      voyageNumber: null,
      serviceCode: asString(filtered?.routeCode),
      imoNumber: null,
      flagCode: null,
    },
    containers,
    charges: { currency: "USD", total: null, lines: [] },
    spotFees: [],
    freeDays: [],
  }
}

function placeFromQuery(place: FclResolvedPlace): FclPlace {
  return {
    code: place.code,
    name: place.name,
    terminal: null,
    countryCode: place.countryCode,
    date: null,
    time: null,
  }
}

function withTerminal(
  city: ReturnType<typeof readMaerskPlace>,
  port: ReturnType<typeof readMaerskPlace>
) {
  return {
    ...city,
    terminal: port.terminal ?? city.terminal,
    date: city.date ?? port.date,
    time: city.time ?? port.time,
  }
}

function firstPriceId(price: Record<string, unknown> | null): string | null {
  for (const item of asArray(price?.pricesPerContainer)) {
    const priceId = asString(asRecord(item)?.priceId)
    if (priceId) {
      return priceId
    }
  }
  return null
}

function joinDateTime(date: string | null, time: string | null): string | null {
  if (!date) {
    return null
  }
  return time ? `${date} ${time}` : date
}
