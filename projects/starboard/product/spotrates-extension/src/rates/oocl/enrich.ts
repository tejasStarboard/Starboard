import type { ContainerLoad } from "@/quote/containers"
import type { FclRateOffer } from "@/rates/fcl/types"
import { ooclDayBounds } from "@/rates/oocl/dates"
import { ooclFetch, type OoclPageSession } from "@/rates/oocl/http"
import type { OoclPlace } from "@/rates/oocl/locations"
import { readOoclSurcharges } from "@/rates/oocl/parse-charges"
import type { OoclParsedOffer } from "@/rates/oocl/parse-offers"
import { asArray, asNumber, asRecord } from "@/rates/read"

const ENRICH_LIMIT = 4
const DETAIL_SIZE_TYPES = ["20GP", "40GP", "40HQ"]

export async function enrichOoclOffers(
  session: OoclPageSession,
  parsed: OoclParsedOffer[],
  input: {
    origin: OoclPlace
    destination: OoclPlace
    containers: ContainerLoad[]
    sizeTypes: string[]
    cntrTypeMap: Record<string, number>
  }
): Promise<FclRateOffer[]> {
  const offers = parsed.map((item) => item.offer)
  const jobs = parsed
    .map((item, index) => ({ item, index }))
    .filter(({ item }) => item.offer.status === "priced")

  await mapPool(jobs, ENRICH_LIMIT, async ({ item, index }) => {
    const lines = await loadSurchargeLines(session, item, input)
    const current = offers[index]
    if (!current || lines.length === 0) {
      return
    }
    offers[index] = {
      ...current,
      charges: {
        ...current.charges,
        lines: [...current.charges.lines, ...lines],
      },
    }
  })

  return offers
}

async function loadSurchargeLines(
  session: OoclPageSession,
  item: OoclParsedOffer,
  input: {
    origin: OoclPlace
    destination: OoclPlace
    containers: ContainerLoad[]
    sizeTypes: string[]
    cntrTypeMap: Record<string, number>
  }
) {
  if (!item.productId || !item.routeId || !item.compositeRouteId) {
    return []
  }

  const bounds = ooclDayBounds(item.etd)
  if (!bounds) {
    return []
  }

  try {
    const detailsResponse = await ooclFetch(
      session,
      "/api/fs_product/client/product/getE2EProductDetails",
      {
        originId: input.origin.id,
        destinationId: input.destination.id,
        transshipmentPortId: "",
        etdFrom: bounds.from,
        etdTo: bounds.to,
        services: null,
        isPriceChange: false,
        cargoNatures: ["GC"],
        obHaulage: "CY",
        ibHaulage: "CY",
        ctnSizeTypes: DETAIL_SIZE_TYPES,
        cntrTypeMap: detailContainerMap(input.cntrTypeMap),
        requester: "FS",
        containerType: "General",
        productId: item.productId,
        routeId: item.routeId,
        compositeRouteId: item.compositeRouteId,
        porCountryCode: input.origin.countryCode,
        fndCountryCode: input.destination.countryCode,
      }
    )
    if (!detailsResponse.ok) {
      return []
    }

    const details = asArray(await detailsResponse.json())
    const detail = asRecord(details[0])
    const oceanRateId = oceanRateIdFromDetail(detail)
    const routeCriteria = asRecord(detail?.routeCriteria)
    if (!detail || oceanRateId === null || !routeCriteria) {
      return []
    }

    const surchargeResponse = await ooclFetch(
      session,
      "/api/fs_product/client/product/searchSurcharge",
      {
        rateCriteria: {
          tariffCode: "006",
          ids: [
            {
              rateSheetId: asNumber(detail.rateSheetId) ?? 4,
              obDepartingInlandRateId: null,
              obMiddleInlandRateId: null,
              oceanRateId,
              ibMiddleInlandRateId: null,
              ibArrivingInlandRateId: null,
              isObDepartingInlandRateCustomized: null,
              isObMiddleInlandRateCustomized: null,
              isIbArrivingInlandRateCustomized: null,
              isIbMiddleInlandRateCustomized: null,
            },
          ],
        },
        routeCriteria,
        requester: "FS",
        obHaulage: "CY",
        ibHaulage: "CY",
        cargoNatures: ["GC"],
        originId: Number(input.origin.id),
        destinationId: Number(input.destination.id),
        productId: item.productId,
        ctnSizeTypes: input.sizeTypes,
        aiFormulated: false,
      }
    )
    if (!surchargeResponse.ok) {
      return []
    }

    return readOoclSurcharges(await surchargeResponse.json(), input.containers)
  } catch {
    return []
  }
}

function detailContainerMap(
  requested: Record<string, number>
): Record<string, number> {
  return {
    "20GP": requested["20GP"] ?? 1,
    "20RF": requested["20RF"] ?? 1,
    "40GP": requested["40GP"] ?? 1,
    "40HQ": requested["40HQ"] ?? 1,
    "40RQ": requested["40RQ"] ?? 1,
  }
}

function oceanRateIdFromDetail(
  detail: Record<string, unknown> | null
): number | null {
  const direct = asNumber(detail?.baseRateId)
  if (direct !== null) {
    return direct
  }
  const rates = asArray(asRecord(detail?.price)?.rates)
  const oceanRate = asRecord(asRecord(rates[0])?.oceanRate)
  return asNumber(oceanRate?.rateId)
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
