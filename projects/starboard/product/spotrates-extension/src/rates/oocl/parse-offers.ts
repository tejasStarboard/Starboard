import type { ContainerLoad } from "@/quote/containers"
import { containerTypeLabel } from "@/quote/containers"
import type {
  FclFreeTime,
  FclRateOffer,
  FclResolvedPlace,
} from "@/rates/fcl/types"
import { ooclSizeType } from "@/rates/oocl/containers"
import { parseOoclStamp } from "@/rates/oocl/dates"
import { oceanTotal, readOoclOceanCharges } from "@/rates/oocl/parse-charges"
import {
  fallbackPlace,
  readOoclRoute,
  vesselFromProduct,
} from "@/rates/oocl/parse-route"
import { asArray, asNumber, asRecord, asString } from "@/rates/read"

export type OoclParsedOffer = {
  offer: FclRateOffer
  productId: string | null
  routeId: string | null
  compositeRouteId: string | null
  etd: string | null
}

export function parseOoclProducts(
  payload: unknown,
  containers: ContainerLoad[],
  route: { origin: FclResolvedPlace; destination: FclResolvedPlace }
): OoclParsedOffer[] {
  const fallback = {
    origin: fallbackPlace(
      route.origin.name,
      route.origin.code,
      route.origin.countryCode
    ),
    destination: fallbackPlace(
      route.destination.name,
      route.destination.code,
      route.destination.countryCode
    ),
  }

  return asArray(asRecord(payload)?.products).flatMap((item, index) => {
    const product = asRecord(item)
    if (!product) {
      return []
    }
    return [parseProduct(product, index, containers, fallback)]
  })
}

function parseProduct(
  product: Record<string, unknown>,
  index: number,
  containers: ContainerLoad[],
  fallback: {
    origin: ReturnType<typeof fallbackPlace>
    destination: ReturnType<typeof fallbackPlace>
  }
): OoclParsedOffer {
  const ids = parseProductKey(asString(product.productUniqueKey))
  const details = standardDetail(product)
  const feeMap = asRecord(details?.containerOceanFeeMap)
  const oceanLines = readOoclOceanCharges(feeMap, containers)
  const priced =
    product.hasInventory === true && oceanLines.length === containers.length
  const route = readOoclRoute(product, fallback)
  const vessel = vesselFromProduct(product)
  const transitDays = asNumber(product.estimatedTransitTimeInDays)
  const offerId = asString(product.productUniqueKey) ?? `oocl-${index}`

  const offer: FclRateOffer = {
    carrierId: "oocl",
    carrierName: "OOCL",
    offerId,
    productName: "E-Spot",
    status: priced ? "priced" : "unavailable",
    unavailableReason: priced ? null : "No space",
    route: {
      origin: route.origin,
      destination: route.destination,
      viaPorts: route.viaPorts,
      legs: route.legs,
    },
    dates: {
      departure: parseOoclStamp(asString(product.etd)),
      arrival: priced ? parseOoclStamp(asString(product.eta)) : null,
      transitMinutes:
        priced && transitDays !== null ? transitDays * 24 * 60 : null,
      deadlines: route.deadlines,
    },
    vessel: {
      name: vessel.name,
      voyageNumber: vessel.voyageNumber,
      serviceCode: vessel.serviceCode,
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
      total: priced ? oceanTotal(oceanLines) : null,
      lines: priced ? oceanLines : [],
    },
    spotFees: [],
    freeDays: priced ? readOoclFreeDays(details?.freeDnds) : [],
  }

  return {
    offer,
    productId: ids?.productId ?? null,
    routeId: ids?.routeId ?? null,
    compositeRouteId: ids?.compositeRouteId ?? null,
    etd: asString(product.etd),
  }
}

function standardDetail(
  product: Record<string, unknown>
): Record<string, unknown> | null {
  const details = asArray(product.productDetails)
  const standard = details.find((item) => {
    const record = asRecord(item)
    return record && !asString(record.packageRuleId)
  })
  return asRecord(standard) ?? asRecord(details[0])
}

function readOoclFreeDays(value: unknown): FclFreeTime[] {
  return asArray(value).flatMap((item) => {
    const record = asRecord(item)
    const days = asNumber(record?.defaultFreeTime)
    if (!record || days === null) {
      return []
    }
    const locationType = asString(record.locationType)?.toLowerCase()
    return [
      {
        bound: locationType === "origin" ? "origin" : "destination",
        placeName: asString(record.location) ?? "Port",
        kind: asString(record.chargeType) ?? "DND",
        days,
        extraDays: asNumber(record.extraDay),
        startEvent: null,
        containerType: null,
      },
    ]
  })
}

function parseProductKey(value: string | null): {
  productId: string
  routeId: string
  compositeRouteId: string
} | null {
  if (!value) {
    return null
  }
  const match = value.match(/^(.+)_(\d+)_(\d+)_(\d+)$/)
  if (!match) {
    return null
  }
  return {
    productId: match[1] ?? "",
    compositeRouteId: `${match[2]}_${match[4]}_${match[3]}`,
    routeId: match[4] ?? "",
  }
}

export function requestedOoclSizeTypes(containers: ContainerLoad[]): string[] {
  return containers.map((container) => ooclSizeType(container.containerType))
}
