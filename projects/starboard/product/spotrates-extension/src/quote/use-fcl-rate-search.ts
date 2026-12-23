import { useEffect, useRef, useState } from "react"

import type { CarrierId } from "@/carriers/catalog"
import type { QuoteFormValues } from "@/quote/quote-form-schema"
import { goesPast, laterWeek, mergeOffers } from "@/rates/fcl/batches"
import type { FclPortSubstitution, FclRateOffer } from "@/rates/fcl/types"
import { defaultDepartureRange, departureRangeFrom } from "@/rates/fcl/view"
import {
  searchFclRates,
  searchableFclCarrierIds,
} from "@/rates/search-fcl-rates"
import { toastCaught, toastError } from "@/toast"

/** The week each carrier's next batch starts at, for those that have one. */
type NextWeeks = Partial<Record<CarrierId, number>>

export function useFclRateSearch(signedInIds: readonly CarrierId[]) {
  const searchId = useRef(0)
  /** Batches the quote page fetched since this are reused. */
  const sharedSince = useRef<number | undefined>(undefined)
  const [searching, setSearching] = useState(false)
  const [loadingMore, setLoadingMore] = useState(false)
  const [offers, setOffers] = useState<FclRateOffer[]>([])
  const [nextWeeks, setNextWeeks] = useState<NextWeeks>({})
  const [substitutions, setSubstitutions] = useState<FclPortSubstitution[]>([])
  const [hasResult, setHasResult] = useState(false)
  const [lastQuery, setLastQuery] = useState<QuoteFormValues | null>(null)
  const [searchGeneration, setSearchGeneration] = useState(0)
  /** The departure dates being listed. */
  const [range, setRange] = useState(() => defaultDepartureRange())

  const result = hasResult ? { offers, substitutions } : null

  // A carrier that answers in batches is asked on until it covers the dates.
  // Choosing a later end date asks again.
  useEffect(() => {
    if (loadingMore) return
    const due = (Object.keys(nextWeeks) as CarrierId[]).filter(
      (carrierId) =>
        !goesPast(
          offers.filter((offer) => offer.carrierId === carrierId),
          range.toDate
        )
    )
    if (due.length > 0) void loadBatches(due)
  }, [loadingMore, nextWeeks, offers, range.toDate])

  /** Drops the last search and anything still arriving for it. */
  function reset() {
    searchId.current += 1
    setSearching(false)
    setLoadingMore(false)
    setHasResult(false)
    setOffers([])
    setNextWeeks({})
    setSubstitutions([])
    setLastQuery(null)
  }

  /**
   * `false` when no carrier answered. Answers the page fetched at or after
   * `since` are reused.
   */
  async function runSearch(values: QuoteFormValues, since?: number) {
    const carrierIds = searchableFclCarrierIds(signedInIds)
    if (carrierIds.length === 0) {
      toastError("Sign in to at least one carrier")
      return false
    }

    const generation = searchId.current + 1
    searchId.current = generation
    sharedSince.current = since
    setSearchGeneration(generation)
    setSearching(true)
    setLoadingMore(false)
    setHasResult(false)
    setOffers([])
    setNextWeeks({})
    setSubstitutions([])
    setLastQuery(values)
    setRange(departureRangeFrom(values.etd))

    const answered = await Promise.all(
      carrierIds.map((carrierId) => searchOne(generation, carrierId, values, 0))
    )

    // A newer search, or a refill, has taken over.
    if (searchId.current !== generation) return true
    setSearching(false)
    return answered.some(Boolean)
  }

  async function loadBatches(carrierIds: CarrierId[]) {
    if (!lastQuery) return
    const generation = searchId.current
    setLoadingMore(true)
    await Promise.all(
      carrierIds.map((carrierId) =>
        searchOne(generation, carrierId, lastQuery, nextWeeks[carrierId] ?? 0)
      )
    )
    if (searchId.current === generation) {
      setLoadingMore(false)
    }
  }

  async function searchOne(
    generation: number,
    carrierId: CarrierId,
    values: QuoteFormValues,
    weekOffset: number
  ) {
    const setNextWeek = (week: number | null) => {
      setNextWeeks((current) => {
        const next = { ...current }
        if (week === null) delete next[carrierId]
        else next[carrierId] = week
        return next
      })
    }

    try {
      const batch = await searchFclRates({
        carrierId,
        originCode: values.origin,
        destinationCode: values.destination,
        containers: values.containers,
        weekOffset,
        etd: values.etd,
        since: sharedSince.current,
      })
      if (searchId.current !== generation) {
        return true
      }

      setHasResult(true)
      setSubstitutions((current) =>
        mergeSubstitutions(current, batch.substitutions ?? [])
      )
      setOffers((current) => mergeOffers(current, batch.offers))
      setNextWeek(laterWeek(batch, weekOffset))
      return true
    } catch (caught: unknown) {
      if (searchId.current === generation) {
        setNextWeek(null)
        toastCaught(caught, "Could not get rates.")
      }
      return false
    }
  }

  return {
    searching,
    loadingMore,
    result,
    lastQuery,
    searchGeneration,
    range,
    setRange,
    runSearch,
    reset,
  }
}

function mergeSubstitutions(
  current: FclPortSubstitution[],
  next: FclPortSubstitution[]
) {
  const key = (item: FclPortSubstitution) => `${item.carrierName} ${item.role}`
  const seen = new Set(current.map(key))
  return [...current, ...next.filter((item) => !seen.has(key(item)))]
}
