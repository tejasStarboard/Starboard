import { useMemo, useState } from "react"

import type { FclRateOffer } from "@/rates/fcl/types"
import {
  filterOffers,
  isRatePageSize,
  isRateSortDirection,
  isRateSortField,
  pageCount,
  paginateOffers,
  rateSort,
  sortOffers,
  type RatePageSize,
  type RateSortDirection,
  type RateSortField,
} from "@/rates/fcl/view"

/** The departure dates listed; they belong to the search that fills them. */
export type DepartureRange = { fromDate: string; toDate: string }

export function useFclRateList(
  offers: FclRateOffer[],
  { fromDate, toDate }: DepartureRange,
  onRangeChange: (range: DepartureRange) => void
) {
  const [directOnly, setDirectOnly] = useState(false)
  const [availableOnly, setAvailableOnly] = useState(true)
  const [sortField, setSortField] = useState<RateSortField>("date")
  const [sortDirection, setSortDirection] = useState<RateSortDirection>("asc")
  const [pageSize, setPageSize] = useState<RatePageSize>(10)
  const [page, setPage] = useState(1)
  const sort = rateSort(sortField, sortDirection)
  const filtersActive = directOnly || availableOnly
  const filterLabel = rateFilterLabel(directOnly, availableOnly)

  const visibleOffers = useMemo(
    () =>
      sortOffers(
        filterOffers(offers, {
          fromDate,
          toDate,
          directOnly,
          availableOnly,
        }),
        sort
      ),
    [availableOnly, directOnly, fromDate, offers, sort, toDate]
  )
  const totalPages = pageCount(visibleOffers.length, pageSize)
  const currentPage = Math.min(page, totalPages)
  const pageOffers = paginateOffers(visibleOffers, currentPage, pageSize)
  const rangeStart =
    visibleOffers.length === 0 ? 0 : (currentPage - 1) * pageSize + 1
  const rangeEnd = Math.min(currentPage * pageSize, visibleOffers.length)

  function changeDateRange(next: { startDate: string; endDate: string }) {
    onRangeChange({ fromDate: next.startDate, toDate: next.endDate })
    setPage(1)
  }

  function changeDirectOnly(checked: boolean) {
    setDirectOnly(checked)
    setPage(1)
  }

  function changeAvailableOnly(checked: boolean) {
    setAvailableOnly(checked)
    setPage(1)
  }

  function changeSortField(value: unknown) {
    if (!isRateSortField(value)) {
      return
    }
    setSortField(value)
    setPage(1)
  }

  function changeSortDirection(value: unknown) {
    if (!isRateSortDirection(value)) {
      return
    }
    setSortDirection(value)
    setPage(1)
  }

  function changePageSize(value: unknown) {
    if (!isRatePageSize(value)) {
      return
    }
    setPageSize(Number(value) as RatePageSize)
    setPage(1)
  }

  return {
    fromDate,
    toDate,
    directOnly,
    availableOnly,
    sort,
    sortField,
    sortDirection,
    pageSize,
    filtersActive,
    filterLabel,
    visibleOffers,
    pageOffers,
    currentPage,
    totalPages,
    rangeStart,
    rangeEnd,
    changeDateRange,
    changeDirectOnly,
    changeAvailableOnly,
    changeSortField,
    changeSortDirection,
    changePageSize,
    previousPage: () => setPage(currentPage - 1),
    nextPage: () => setPage(currentPage + 1),
  }
}

function rateFilterLabel(directOnly: boolean, availableOnly: boolean): string {
  const selected = [
    directOnly ? "Direct only" : null,
    availableOnly ? "Available only" : null,
  ].filter((value): value is string => value !== null)

  return selected.length > 0 ? `Filter: ${selected.join(", ")}` : "Filter"
}
