import { FCL_CONTAINER_TYPES, type ContainerLoad } from "@/quote/containers"
import type { FclRateQuery, FclResolvedPlace } from "@/rates/fcl/types"

export function isFclRateQuery(value: unknown): value is FclRateQuery {
  if (!value || typeof value !== "object") {
    return false
  }

  const query = value as Partial<FclRateQuery>
  return (
    isResolvedPlace(query.origin) &&
    isResolvedPlace(query.destination) &&
    Array.isArray(query.containers) &&
    query.containers.every(isContainerLoad) &&
    typeof query.commodityId === "string" &&
    typeof query.weekOffset === "number" &&
    isIsoDate(query.etd)
  )
}

function isIsoDate(value: unknown): value is string {
  return typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)
}

function isResolvedPlace(value: unknown): value is FclResolvedPlace {
  if (!value || typeof value !== "object") {
    return false
  }
  const place = value as Partial<FclResolvedPlace>
  return (
    typeof place.code === "string" &&
    typeof place.name === "string" &&
    typeof place.countryCode === "string" &&
    (place.nearby === undefined || Array.isArray(place.nearby))
  )
}

function isContainerLoad(value: unknown): value is ContainerLoad {
  if (!value || typeof value !== "object") {
    return false
  }
  const load = value as Partial<ContainerLoad>
  return (
    typeof load.containerType === "string" &&
    FCL_CONTAINER_TYPES.some((type) => type === load.containerType) &&
    typeof load.qty === "number" &&
    Number.isInteger(load.qty) &&
    load.qty > 0 &&
    typeof load.weightKg === "number" &&
    Number.isFinite(load.weightKg) &&
    load.weightKg > 0
  )
}
