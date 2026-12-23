import type { ContainerLoad } from "@/quote/containers"
import type { FclRateQuery, FclRateSearchResult } from "@/rates/fcl/types"
import {
  loadOneCommodityGroups,
  type OneCommodityGroup,
} from "@/rates/one/commodity"
import {
  ONE_FURNITURE_COMMODITY,
  oneContainerPayload,
  oneContainerSpec,
} from "@/rates/one/containers"
import { oneGet, onePost, readOnePageSession } from "@/rates/one/http"
import { portSubstitutions, usedPlace } from "@/rates/match/resolve"
import { resolveOnePlace, type OnePlace } from "@/rates/one/locations"
import { readOneFreeDays } from "@/rates/one/parse-free-days"
import { parseOneSailings, type OneParsedOffer } from "@/rates/one/parse-offers"
import { asArray, asRecord, asString } from "@/rates/read"

const DND_LIMIT = 3

export async function searchOneRatesFromPage(
  query: FclRateQuery
): Promise<FclRateSearchResult> {
  const session = readOnePageSession()
  const [from, to] = await Promise.all([
    resolveOnePlace(session, query.origin, "origin"),
    resolveOnePlace(session, query.destination, "destination"),
  ])
  const origin = from.port
  const destination = to.port
  for (const container of query.containers) {
    oneContainerSpec(container.containerType)
  }

  const sessionId = crypto.randomUUID()
  const trip = await loadOneTrip(session, origin, destination)
  await assertOneSchedule(session, {
    origin,
    destination,
    serviceScopeCode: trip.serviceScopeCode,
    porRhqCode: trip.porRhqCode,
    sessionId,
    etd: query.etd,
  })

  const commodityGroups = await loadOneCommodityGroups(session, {
    origin,
    destination,
    containers: query.containers,
    serviceScopeCode: trip.serviceScopeCode,
    sessionId,
  })

  const payload = await onePost(
    session,
    "/quotation/schedules/vessel-dates-booking",
    vesselDatesBody({
      origin,
      destination,
      containers: query.containers,
      commodityGroups,
      serviceScopeCode: trip.serviceScopeCode,
      sessionId,
    })
  )

  const parsed = parseOneSailings(
    payload,
    query.containers,
    {
      origin: usedPlace(query.origin, from.note),
      destination: usedPlace(query.destination, to.note),
    },
    query.etd
  )

  await attachFreeDays(session, parsed, {
    origin,
    destination,
    containers: query.containers,
    serviceScopeCode: trip.serviceScopeCode,
  })

  return {
    offers: parsed.map((item) => item.offer),
    loadMore: false,
    nextWeekOffset: null,
    substitutions: portSubstitutions("ONE", [
      { role: "origin", place: query.origin, note: from.note },
      { role: "destination", place: query.destination, note: to.note },
    ]),
  }
}

async function loadOneTrip(
  session: ReturnType<typeof readOnePageSession>,
  origin: OnePlace,
  destination: OnePlace
): Promise<{ serviceScopeCode: string; porRhqCode: string | null }> {
  const payload = await oneGet(session, "/quotation/trips", {
    fromCode: origin.code,
    toCode: destination.code,
    originLocationType: "CY",
    destinationLocationType: "CY",
    searchFrom: "all",
  })
  const trip = asRecord(asArray(asRecord(payload)?.data)[0])
  const serviceScopeCode = asString(trip?.serviceScopeCode)
  if (!trip || !serviceScopeCode) {
    throw new Error("ONE has no rate for this route.")
  }
  return {
    serviceScopeCode,
    porRhqCode: asString(asRecord(trip.origin)?.regionHeadQuarter),
  }
}

async function assertOneSchedule(
  session: ReturnType<typeof readOnePageSession>,
  input: {
    origin: OnePlace
    destination: OnePlace
    serviceScopeCode: string
    porRhqCode: string | null
    sessionId: string
    etd: string
  }
) {
  const payload = await oneGet(
    session,
    "/quotation/schedules/schedule-rates-information",
    {
      originLoc: input.origin.code,
      destinationLoc: input.destination.code,
      originLocationType: "CY",
      destinationLocationType: "CY",
      includeSvcScopeCd: input.serviceScopeCode,
      sessionId: input.sessionId,
      ...(input.porRhqCode ? { porRhqCode: input.porRhqCode } : {}),
    }
  )
  const maxDate = asString(
    asRecord(asRecord(payload)?.data)?.maxDepartureDateEstimated
  )
  if (maxDate && input.etd > maxDate) {
    throw new Error("ONE has no sailings on or after this ETD.")
  }
}

function vesselDatesBody(input: {
  origin: OnePlace
  destination: OnePlace
  containers: ContainerLoad[]
  commodityGroups: OneCommodityGroup[]
  serviceScopeCode: string
  sessionId: string
}) {
  const excludeCodes =
    input.commodityGroups[0]?.exclude.map((item) => item.commodityCode) ?? []
  return {
    originLoc: input.origin.code,
    originLocationType: "CY",
    destinationLoc: input.destination.code,
    destinationLocationType: "CY",
    containers: input.containers.map((container) => ({
      ...oneContainerPayload(container),
      commodityGroups: [
        {
          commodityGroup: input.commodityGroups[0]?.commodityGroup ?? "FAK DRY",
          exclude: excludeCodes,
          reeferType: "",
        },
      ],
      availPolPods: [
        {
          polLocationCode: input.origin.code,
          podLocationCode: input.destination.code,
        },
      ],
      isInland: false,
    })),
    commodityCode: ONE_FURNITURE_COMMODITY,
    reeferType: "",
    isSoc: false,
    isFoodGrade: false,
    commodityGroups: input.commodityGroups,
    polLocs: ["all"],
    podLocs: ["all"],
    serviceScopeCode: input.serviceScopeCode,
    includeSvcScopeCd: [input.serviceScopeCode],
    sessionId: input.sessionId,
    isInlandProcess: false,
  }
}

async function attachFreeDays(
  session: ReturnType<typeof readOnePageSession>,
  parsed: OneParsedOffer[],
  input: {
    origin: OnePlace
    destination: OnePlace
    containers: ContainerLoad[]
    serviceScopeCode: string
  }
) {
  const jobs = parsed
    .map((item, index) => ({ item, index }))
    .filter(({ item }) => item.offer.status === "priced")

  await mapPool(jobs, DND_LIMIT, async ({ item, index }) => {
    if (
      !item.yard.origin ||
      !item.yard.destination ||
      !item.effectiveDateTime
    ) {
      return
    }
    try {
      const payload = await onePost(
        session,
        "/quotation/demurrage-detention-info",
        {
          originUNLocationCode: input.origin.code,
          destinationUNLocationCode: input.destination.code,
          effectiveDateTime: item.effectiveDateTime,
          containerCargos: input.containers.map((container) => {
            const spec = oneContainerSpec(container.containerType)
            return {
              equipmentIsoCode: spec.equipmentIsoCode,
              equipmentONECntrTpSz: spec.equipmentONECntrTpSz,
              quantity: container.qty,
            }
          }),
          additionalDays: 1,
          oftCurrency: "USD",
          commodityCode: ONE_FURNITURE_COMMODITY,
          porYardCode: item.yard.origin,
          delYardCode: item.yard.destination,
          serviceScope: item.serviceScope ?? input.serviceScopeCode,
        }
      )
      const current = parsed[index]
      if (!current) {
        return
      }
      parsed[index] = {
        ...current,
        offer: {
          ...current.offer,
          freeDays: readOneFreeDays(payload, {
            origin: input.origin.name,
            destination: input.destination.name,
          }),
        },
      }
    } catch {
      // Keep the sailing even if free time is missing.
    }
  })
}

async function mapPool<T>(
  items: T[],
  limit: number,
  worker: (item: T) => Promise<void>
): Promise<void> {
  let next = 0
  async function run(): Promise<void> {
    while (next < items.length) {
      const index = next
      next += 1
      const item = items[index]
      if (item !== undefined) {
        await worker(item)
      }
    }
  }

  await Promise.all(
    Array.from({ length: Math.min(limit, items.length) }, () => run())
  )
}
