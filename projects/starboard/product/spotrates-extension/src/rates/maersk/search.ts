import type { FclRateQuery, FclRateSearchResult } from "@/rates/fcl/types"
import { maerskContainerSpec } from "@/rates/maersk/containers"
import {
  maerskCorrelationId,
  maerskOfferFetch,
  readMaerskPageSession,
  todayPriceDate,
} from "@/rates/maersk/http"
import { resolveMaerskPlace } from "@/rates/maersk/locations"
import { parseMaerskOffers } from "@/rates/maersk/parse-offers"
import { LAST_START_WEEK, maerskStartWeek } from "@/rates/maersk/weeks"
import { portSubstitutions, usedPlace } from "@/rates/match/resolve"

export async function searchMaerskRatesFromPage(
  query: FclRateQuery
): Promise<FclRateSearchResult> {
  const session = readMaerskPageSession()
  const [origin, destination] = await Promise.all([
    resolveMaerskPlace(query.origin, "origin"),
    resolveMaerskPlace(query.destination, "destination"),
  ])
  // A first search asks for week 0, a following batch for a later one.
  const weekOffset = Math.max(query.weekOffset, maerskStartWeek(query.etd))

  const response = await maerskOfferFetch(session, {
    from: origin.offer,
    to: destination.offer,
    containers: query.containers.map((container) => {
      const spec = maerskContainerSpec(container.containerType)
      return {
        isoCode: spec.isoCode,
        size: spec.size,
        type: spec.type,
        weight: container.weightKg,
        quantity: container.qty,
        isReefer: spec.isReefer,
        isNonOperatingReefer: spec.isNonOperatingReefer,
        isShipperOwnedContainer: false,
      }
    }),
    shipmentPriceCalculationDate: todayPriceDate(),
    initialWeekOffset: weekOffset,
    recommendationId: null,
    maerskCorrelationId: maerskCorrelationId(),
    commodity: {
      id: query.commodityId,
      isDangerous: false,
      dangerousDetails: [],
    },
    unit: "KG",
    brandCode: "MAEU",
    priceOwnerCode: session.customerCode,
    loadAFLS: false,
    weekOffset,
  })

  if (response.status === 401) {
    throw new Error("Sign in to Maersk to get rates.")
  }
  if (!response.ok) {
    throw new Error("Could not get rates.")
  }

  const result = parseMaerskOffers(await response.json(), query.containers, {
    origin: usedPlace(query.origin, origin.note),
    destination: usedPlace(query.destination, destination.note),
  })
  return {
    ...result,
    // Maersk can offer a later batch that it then refuses to start at.
    loadMore:
      result.loadMore && (result.nextWeekOffset ?? 0) <= LAST_START_WEEK,
    substitutions: portSubstitutions("Maersk", [
      { role: "origin", place: query.origin, note: origin.note },
      { role: "destination", place: query.destination, note: destination.note },
    ]),
  }
}
