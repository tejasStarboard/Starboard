import type { FclRateOffer } from "@/rates/fcl/types"

export const RATE_PAGE_SIZES = [10, 25, 50] as const
export type RatePageSize = (typeof RATE_PAGE_SIZES)[number]

export const RATE_SORTS = [
  "date-asc",
  "date-desc",
  "price-asc",
  "price-desc",
] as const
export type RateSort = (typeof RATE_SORTS)[number]

export const RATE_SORT_FIELDS = ["date", "price"] as const
export type RateSortField = (typeof RATE_SORT_FIELDS)[number]

export const RATE_SORT_DIRECTIONS = ["asc", "desc"] as const
export type RateSortDirection = (typeof RATE_SORT_DIRECTIONS)[number]

export const RATE_SORT_LABELS: Record<RateSort, string> = {
  "date-asc": "Earliest departure",
  "date-desc": "Latest departure",
  "price-asc": "Lowest price",
  "price-desc": "Highest price",
}

export const RATE_SORT_FIELD_LABELS: Record<RateSortField, string> = {
  date: "Date",
  price: "Price",
}

export const RATE_SORT_DIRECTION_LABELS: Record<RateSortDirection, string> = {
  asc: "Ascending",
  desc: "Descending",
}

export function isRateSort(value: unknown): value is RateSort {
  return RATE_SORTS.some((sort) => sort === value)
}

export function isRateSortField(value: unknown): value is RateSortField {
  return RATE_SORT_FIELDS.some((field) => field === value)
}

export function isRateSortDirection(
  value: unknown
): value is RateSortDirection {
  return RATE_SORT_DIRECTIONS.some((direction) => direction === value)
}

export function rateSort(
  field: RateSortField,
  direction: RateSortDirection
): RateSort {
  return `${field}-${direction}`
}

export function isRatePageSize(value: unknown): value is RatePageSize {
  return RATE_PAGE_SIZES.some((size) => size === Number(value))
}

export function localIsoDate(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, "0")
  const day = String(date.getDate()).padStart(2, "0")
  return `${year}-${month}-${day}`
}

export function defaultDepartureRange(now = new Date()): {
  fromDate: string
  toDate: string
} {
  return departureRangeFrom(localIsoDate(now))
}

export function departureRangeFrom(fromDate: string): {
  fromDate: string
  toDate: string
} {
  const [year, month, day] = fromDate.split("-").map(Number)
  const from = new Date(year ?? 0, (month ?? 1) - 1, day ?? 1)
  const to = new Date(from)
  to.setMonth(to.getMonth() + 1)
  return {
    fromDate: localIsoDate(from),
    toDate: localIsoDate(to),
  }
}

export function departureDay(value: string | null): string | null {
  if (!value) {
    return null
  }
  const day = value.slice(0, 10)
  return /^\d{4}-\d{2}-\d{2}$/.test(day) ? day : null
}

export type RateListFilters = {
  fromDate: string
  toDate: string
  directOnly: boolean
  availableOnly: boolean
}

function isDirectOffer(offer: FclRateOffer): boolean {
  return offer.route.viaPorts.length === 0
}

function isAvailableOffer(offer: FclRateOffer): boolean {
  return offer.status === "priced"
}

export function filterOffers(
  offers: FclRateOffer[],
  filters: RateListFilters
): FclRateOffer[] {
  return offers.filter((offer) => {
    if (!matchesDateRange(offer, filters.fromDate, filters.toDate)) {
      return false
    }
    if (filters.directOnly && !isDirectOffer(offer)) {
      return false
    }
    if (filters.availableOnly && !isAvailableOffer(offer)) {
      return false
    }
    return true
  })
}

function matchesDateRange(
  offer: FclRateOffer,
  fromDate: string,
  toDate: string
): boolean {
  const day = departureDay(offer.dates.departure)
  if (!day) {
    return !fromDate && !toDate
  }
  if (fromDate && day < fromDate) {
    return false
  }
  if (toDate && day > toDate) {
    return false
  }
  return true
}

export function sortOffers(
  offers: FclRateOffer[],
  sort: RateSort
): FclRateOffer[] {
  return [...offers].sort((left, right) => compareOffers(left, right, sort))
}

export function pageCount(total: number, pageSize: number): number {
  return Math.max(1, Math.ceil(total / pageSize))
}

export function paginateOffers(
  offers: FclRateOffer[],
  page: number,
  pageSize: number
): FclRateOffer[] {
  const start = (page - 1) * pageSize
  return offers.slice(start, start + pageSize)
}

function compareOffers(
  left: FclRateOffer,
  right: FclRateOffer,
  sort: RateSort
): number {
  if (sort === "date-asc" || sort === "date-desc") {
    const leftDay = departureDay(left.dates.departure)
    const rightDay = departureDay(right.dates.departure)
    if (!leftDay && !rightDay) {
      return 0
    }
    if (!leftDay) {
      return 1
    }
    if (!rightDay) {
      return -1
    }
    const byDate =
      sort === "date-asc"
        ? leftDay.localeCompare(rightDay)
        : rightDay.localeCompare(leftDay)
    return byDate !== 0 ? byDate : comparePrice(left, right, "price-asc")
  }

  const byPrice = comparePrice(left, right, sort)
  if (byPrice !== 0) {
    return byPrice
  }

  const leftDay = departureDay(left.dates.departure)
  const rightDay = departureDay(right.dates.departure)
  if (!leftDay || !rightDay) {
    return 0
  }
  return leftDay.localeCompare(rightDay)
}

function comparePrice(
  left: FclRateOffer,
  right: FclRateOffer,
  sort: "price-asc" | "price-desc"
): number {
  const leftPrice = offerPrice(left)
  const rightPrice = offerPrice(right)
  if (leftPrice === null && rightPrice === null) {
    return 0
  }
  if (leftPrice === null) {
    return 1
  }
  if (rightPrice === null) {
    return -1
  }
  return sort === "price-asc" ? leftPrice - rightPrice : rightPrice - leftPrice
}

function offerPrice(offer: FclRateOffer): number | null {
  if (offer.status !== "priced" || offer.charges.total === null) {
    return null
  }
  return offer.charges.total
}
