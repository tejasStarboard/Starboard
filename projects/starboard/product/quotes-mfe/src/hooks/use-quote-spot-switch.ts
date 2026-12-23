import {
  usePageContributions,
  type RemoteContributions,
} from "@workspace/shell-kit"
import { useEffect, useLayoutEffect, useRef } from "react"

import { SpotStatusItem } from "@/components/status/spot-status-item"
import { useQuoteSync } from "@/hooks/use-quote-sync"
import { useSpotSearch } from "@/hooks/use-spot-rates"
import {
  spotBlockedReason,
  spotLaneKey,
  spotLaneOf,
  type SpotLane,
} from "@/lib/spot-rate-search"
import {
  departureFor,
  runFor,
  spotSearch,
  type SpotQuote,
} from "@/lib/spot-search-store"

type CurrentLane = Parameters<typeof spotBlockedReason>[0] & {
  containers?: SpotLane["containers"]
}

const QUOTE_PAGE_ITEMS: RemoteContributions = {
  remoteId: "quotes-mfe:quote-page",
  statusBar: [{ id: "spot-rates", alignment: "left", render: SpotStatusItem }],
}

/**
 * The quote's spot rates switch. It is offered to the status bar and to the
 * extension for as long as the quote is on screen.
 */
export function useQuoteSpotSwitch({
  quote,
  blocked,
  lane,
  currentLane,
}: {
  quote: SpotQuote
  blocked: string | null
  /** The lane on screen, as last rendered. */
  lane: CurrentLane | undefined
  /** The same lane, read at the moment of a search. */
  currentLane: () => CurrentLane | undefined
}) {
  const snapshot = useSpotSearch()
  const on = snapshot.on.has(quote.id)
  const laneKey = spotLaneKey(spotLaneOf(lane))
  usePageContributions(QUOTE_PAGE_ITEMS)

  function search(departsFrom?: string) {
    const onScreen = currentLane()
    if (spotBlockedReason(onScreen)) return
    void spotSearch.search(quote, spotLaneOf(onScreen), departsFrom)
  }

  function setOn(next: boolean) {
    spotSearch.setOn(quote.id, next)
    if (next) search()
  }

  useQuoteSync(
    quote.id,
    {
      ...spotLaneOf(lane),
      serviceMode: lane?.primaryServiceType ?? "fcl",
      spot: {
        on,
        departsFrom: departureFor(snapshot, quote.id),
        searchedAt: runFor(snapshot, quote.id, laneKey)?.startedAt ?? null,
      },
    },
    (departsFrom) => {
      spotSearch.setOn(quote.id, true)
      search(departsFrom)
    }
  )

  // The bar keeps one handle; this keeps it pointing at the latest quote.
  const latest = useRef(setOn)
  useLayoutEffect(() => {
    latest.current = setOn
  })
  useEffect(() => {
    spotSearch.showPage({
      quoteId: quote.id,
      laneKey,
      blocked,
      setOn: (next) => latest.current(next),
    })
    return () => spotSearch.showPage(null)
  }, [quote.id, laneKey, blocked])

  return { on, setOn }
}
