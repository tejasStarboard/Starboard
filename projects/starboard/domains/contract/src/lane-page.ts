import type { FreightContractRate } from "./details"

export const CONTRACT_LANE_SORTS = [
  "origin",
  "destination",
  "buy",
  "transit",
] as const

export type ContractLaneSort = (typeof CONTRACT_LANE_SORTS)[number]
export type ContractLaneSortDir = "asc" | "desc"

export const CONTRACT_LANE_PAGE_SIZE = 25
export const CONTRACT_LANE_PAGE_MAX = 100

export type ContractLaneListQuery = {
  limit: number
  offset: number
  sort?: ContractLaneSort
  dir?: ContractLaneSortDir
}

export type ContractLanePage = {
  items: FreightContractRate[]
  total: number
  limit: number
  offset: number
}

function compareText(left: string, right: string) {
  return left.trim().localeCompare(right.trim(), undefined, {
    sensitivity: "base",
  })
}

function buyValue(rate: FreightContractRate) {
  const amounts = rate.equipment
    .map((row) => Number(row.buyAmount))
    .filter((value) => Number.isFinite(value))
  if (amounts.length === 0) return Number.POSITIVE_INFINITY
  return Math.min(...amounts)
}

function transitValue(rate: FreightContractRate) {
  if (rate.transitDaysMin != null) return rate.transitDaysMin
  if (rate.transitDaysMax != null) return rate.transitDaysMax
  return Number.POSITIVE_INFINITY
}

export function isContractLaneSort(value: string): value is ContractLaneSort {
  return (CONTRACT_LANE_SORTS as readonly string[]).includes(value)
}

export function sortContractLanes(
  rates: FreightContractRate[],
  sort?: ContractLaneSort,
  dir: ContractLaneSortDir = "asc"
): FreightContractRate[] {
  if (!sort) return [...rates]
  const sign = dir === "desc" ? -1 : 1
  return rates
    .map((rate, index) => ({ rate, index }))
    .sort((left, right) => {
      let cmp = 0
      if (sort === "origin") {
        cmp = compareText(left.rate.origin, right.rate.origin)
      } else if (sort === "destination") {
        cmp = compareText(left.rate.destination, right.rate.destination)
      } else if (sort === "buy") {
        cmp = buyValue(left.rate) - buyValue(right.rate)
      } else {
        cmp = transitValue(left.rate) - transitValue(right.rate)
      }
      if (cmp === 0) cmp = left.index - right.index
      return cmp * sign
    })
    .map((item) => item.rate)
}

export function pageContractLanes(
  rates: FreightContractRate[],
  query: ContractLaneListQuery
): ContractLanePage {
  const sorted = sortContractLanes(rates, query.sort, query.dir ?? "asc")
  return {
    items: sorted.slice(query.offset, query.offset + query.limit),
    total: sorted.length,
    limit: query.limit,
    offset: query.offset,
  }
}

export function pageIndexForLane(
  rates: FreightContractRate[],
  laneId: string,
  query: Omit<ContractLaneListQuery, "offset">
) {
  const sorted = sortContractLanes(rates, query.sort, query.dir ?? "asc")
  const index = sorted.findIndex((rate) => rate.id === laneId)
  if (index < 0) return 0
  return Math.floor(index / query.limit)
}
