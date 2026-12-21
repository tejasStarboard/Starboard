import { BOOKING_STATUSES, isBookingStatus } from "@workspace/bookings"
import { isFreightLaneMode } from "@workspace/quotes"

import {
  emptyBookingListFilters,
  type BookingListFilters,
  type BrowseLayout,
} from "@/lib/booking-display"

export type BookingListSearch = {
  q?: string
  customer?: string
  mode?: string[]
  status?: string[]
  page?: number
  layout?: BrowseLayout
  quoteId?: string
  cleared?: boolean
}

function csv(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value.map((item) => String(item).trim()).filter(Boolean)
  }
  if (typeof value !== "string" && typeof value !== "number") return []
  return String(value)
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean)
}

export function parseBookingListSearch(
  search: Record<string, unknown>
): BookingListSearch {
  const page = Number(search.page)
  const mode = csv(search.mode).filter(isFreightLaneMode)
  const status = csv(search.status).filter(isBookingStatus)
  return {
    q: typeof search.q === "string" && search.q ? search.q : undefined,
    customer:
      typeof search.customer === "string" && search.customer
        ? search.customer
        : undefined,
    mode: mode.length ? mode : undefined,
    status: status.length ? status : undefined,
    page: Number.isInteger(page) && page > 0 ? page : undefined,
    layout:
      search.layout === "board" || search.layout === "list"
        ? search.layout
        : undefined,
    quoteId: typeof search.quoteId === "string" ? search.quoteId : undefined,
    cleared:
      search.cleared === true || search.cleared === "true" ? true : undefined,
  }
}

export function filtersFromSearch(
  search: BookingListSearch
): BookingListFilters {
  if (search.cleared) return emptyBookingListFilters()
  return {
    q: search.q ?? "",
    customer: search.customer ?? "",
    mode: search.mode ?? [],
    status: (search.status ?? []).filter(isBookingStatus),
  }
}

export function searchFromFilters(
  filters: BookingListFilters,
  extras: {
    page?: number
    layout?: BrowseLayout
    quoteId?: string
    cleared?: boolean
  } = {}
): BookingListSearch {
  return {
    q: filters.q || undefined,
    customer: filters.customer || undefined,
    mode: filters.mode.length ? filters.mode : undefined,
    status: filters.status.length ? filters.status : undefined,
    page: extras.page && extras.page > 0 ? extras.page : undefined,
    layout: extras.layout,
    quoteId: extras.quoteId,
    cleared: extras.cleared ? true : undefined,
  }
}

export { BOOKING_STATUSES }
