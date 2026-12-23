import { useMediaQuery } from "@workspace/shell-kit"
import { useSyncExternalStore } from "react"

import { spotLaneKey, type SpotLane } from "@/lib/spot-rate-search"
import { IDLE_SPOT_RATES, type SpotRatesState } from "@/lib/spot-rate-state"
import {
  departureFor,
  runFor,
  spotSearch,
  type SpotQuote,
} from "@/lib/spot-search-store"

export type SpotRates = SpotRatesState & {
  departsFrom: string
  /** Searches the carriers, from a new departure date when one is given. */
  search: (departsFrom?: string) => void
}

export function useSpotSearch() {
  return useSyncExternalStore(spotSearch.subscribe, spotSearch.getSnapshot)
}

/** The shell drops its status bar on narrow windows. */
export function useHasStatusBar() {
  return useMediaQuery("(min-width: 768px)")
}

/** Carrier rates fetched by the extension for the lane on screen. */
export function useSpotRates(quote: SpotQuote, lane: SpotLane): SpotRates {
  const snapshot = useSpotSearch()
  const departsFrom = departureFor(snapshot, quote.id)
  const run = runFor(snapshot, quote.id, spotLaneKey(lane))

  return {
    ...(run ? run.state : IDLE_SPOT_RATES),
    departsFrom,
    search: (from = departsFrom) => void spotSearch.search(quote, lane, from),
  }
}
