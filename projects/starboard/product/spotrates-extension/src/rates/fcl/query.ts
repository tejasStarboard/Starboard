import type { ContainerLoad } from "@/quote/containers"
import type { FclRateQuery, FclResolvedPlace } from "@/rates/fcl/types"

export const FCL_DEFAULT_COMMODITY_ID = "002001"

export function buildFclRateQuery(input: {
  origin: FclResolvedPlace
  destination: FclResolvedPlace
  containers: ContainerLoad[]
  weekOffset?: number
  etd: string
}): FclRateQuery {
  return {
    origin: input.origin,
    destination: input.destination,
    containers: input.containers,
    commodityId: FCL_DEFAULT_COMMODITY_ID,
    weekOffset: input.weekOffset ?? 0,
    etd: input.etd,
  }
}
