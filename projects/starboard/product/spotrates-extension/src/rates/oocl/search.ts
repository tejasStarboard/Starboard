import type { FclRateQuery, FclRateSearchResult } from "@/rates/fcl/types"
import { ooclSizeType } from "@/rates/oocl/containers"
import { enrichOoclOffers } from "@/rates/oocl/enrich"
import { portSubstitutions, usedPlace } from "@/rates/match/resolve"
import {
  ooclFetch,
  ooclSearchWindow,
  readOoclPageSession,
} from "@/rates/oocl/http"
import { resolveOoclPlace } from "@/rates/oocl/locations"
import {
  parseOoclProducts,
  requestedOoclSizeTypes,
} from "@/rates/oocl/parse-offers"

export async function searchOoclRatesFromPage(
  query: FclRateQuery
): Promise<FclRateSearchResult> {
  const session = readOoclPageSession()
  const [from, to] = await Promise.all([
    resolveOoclPlace(session, query.origin, "origin"),
    resolveOoclPlace(session, query.destination, "destination"),
  ])
  const origin = from.port
  const destination = to.port

  const sizeTypes = requestedOoclSizeTypes(query.containers)
  const cntrTypeMap = Object.fromEntries(
    query.containers.map((container) => [
      ooclSizeType(container.containerType),
      container.qty,
    ])
  )
  const window = ooclSearchWindow(query.etd)
  if (!window) {
    throw new Error("OOCL has no sailings on or after this ETD.")
  }

  const response = await ooclFetch(
    session,
    "/api/fs_product/client/product/searchAllInOneE2EProduct",
    {
      traceId: null,
      requester: "FS",
      originId: origin.id,
      destinationId: destination.id,
      obHaulage: "CY",
      ibHaulage: "CY",
      containerType: "General",
      cargoNatures: ["GC"],
      ctnSizeTypes: sizeTypes,
      startTime: window.startTime,
      endTime: window.endTime,
      searchtimetype: "ETD",
      transhipmentPortId: null,
      vesselName: "",
      services: [],
      porCountryCode: origin.countryCode,
      fndCountryCode: destination.countryCode,
      cntrTypeMap,
      recommendationId: "",
      operation: "user_search",
      cargoCategory: "GENERAL",
      isGlobalSearch: false,
    }
  )

  if (response.status === 401 || response.status === 403) {
    throw new Error("Sign in to OOCL to get rates.")
  }
  if (!response.ok) {
    throw new Error("Could not get rates.")
  }

  const parsed = parseOoclProducts(await response.json(), query.containers, {
    origin: usedPlace(query.origin, from.note),
    destination: usedPlace(query.destination, to.note),
  })
  const offers = await enrichOoclOffers(session, parsed, {
    origin,
    destination,
    containers: query.containers,
    sizeTypes,
    cntrTypeMap,
  })

  return {
    offers,
    loadMore: false,
    nextWeekOffset: null,
    substitutions: portSubstitutions("OOCL", [
      { role: "origin", place: query.origin, note: from.note },
      { role: "destination", place: query.destination, note: to.note },
    ]),
  }
}
