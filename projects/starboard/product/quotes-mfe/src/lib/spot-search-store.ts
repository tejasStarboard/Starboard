import { openSpotLink, type SpotLink } from "@/lib/spot-rate-link"
import {
  buildSpotSearch,
  isoDay,
  spotLaneKey,
  spotLaneOf,
  type SpotLane,
} from "@/lib/spot-rate-search"
import {
  applySpotMessage,
  IDLE_SPOT_RATES,
  NO_EXTENSION,
  stoppedSpotRates,
  type SpotRatesState,
} from "@/lib/spot-rate-state"

export type SpotQuote = { id: string; label: string }

/** The one search on the go, and the quote it was asked for. */
export type SpotSearchRun = {
  quote: SpotQuote
  lane: SpotLane
  departsFrom: string
  /** Tells one search from the next. */
  startedAt: number
  state: SpotRatesState
}

/** The quote on screen, so the status bar can switch spot rates for it. */
export type SpotQuotePage = {
  quoteId: string
  /** `spotLaneKey` of the lane on screen. */
  laneKey: string
  /** Why nothing can be searched for it yet. */
  blocked: string | null
  setOn: (on: boolean) => void
}

export type SpotSearchSnapshot = {
  page: SpotQuotePage | null
  run: SpotSearchRun | null
  /** Quotes whose spot rates switch is on. */
  on: ReadonlySet<string>
  /** Departure date picked on a quote; today when none was. */
  departures: ReadonlyMap<string, string>
}

/** The departure date picked on a quote; today when none was. */
export function departureFor(
  snapshot: SpotSearchSnapshot,
  quoteId: string
): string {
  return snapshot.departures.get(quoteId) ?? isoDay(new Date())
}

/** The search whose results belong to the lane and date a quote is showing. */
export function runFor(
  snapshot: SpotSearchSnapshot,
  quoteId: string,
  laneKey: string
): SpotSearchRun | null {
  const { run } = snapshot
  return run?.quote.id === quoteId &&
    run.departsFrom === departureFor(snapshot, quoteId) &&
    spotLaneKey(run.lane) === laneKey
    ? run
    : null
}

/**
 * Lives outside any page, so a search carries on after the quote is left and
 * the status bar can follow it. A reload forgets it.
 */
export function createSpotSearchStore(
  deps = { openLink: openSpotLink, buildSearch: buildSpotSearch }
) {
  let snapshot: SpotSearchSnapshot = {
    page: null,
    run: null,
    on: new Set(),
    departures: new Map(),
  }
  const listeners = new Set<() => void>()
  let link: SpotLink | null = null
  let latest = 0

  function publish(next: Partial<SpotSearchSnapshot>) {
    snapshot = { ...snapshot, ...next }
    for (const listener of listeners) listener()
  }

  function drop() {
    latest += 1
    link?.close()
    link = null
  }

  async function search(
    quote: SpotQuote,
    lane: SpotLane,
    departsFrom?: string
  ) {
    drop()
    const current = latest
    const isCurrent = () => latest === current
    const from =
      departsFrom ?? snapshot.departures.get(quote.id) ?? isoDay(new Date())
    const run: SpotSearchRun = {
      quote,
      lane: spotLaneOf(lane),
      departsFrom: from,
      startedAt: Date.now(),
      state: { ...IDLE_SPOT_RATES, status: "searching" },
    }
    publish({
      run,
      departures: new Map(snapshot.departures).set(quote.id, from),
    })

    const update = (change: (state: SpotRatesState) => SpotRatesState) => {
      if (!isCurrent() || !snapshot.run) return
      publish({
        run: { ...snapshot.run, state: change(snapshot.run.state) },
      })
    }
    const stop = (problem: string) => {
      update((state) => stoppedSpotRates(state, problem))
    }

    const request = await deps.buildSearch(run.lane, from).catch(() => ({
      problem: "Could not check the ports. Try again.",
    }))
    if (!isCurrent()) return
    if ("problem" in request) return stop(request.problem)

    let answered = false
    const opened = deps.openLink({
      onMessage: (message) => {
        if (!isCurrent()) return
        answered = true
        update((state) => applySpotMessage(state, message))
        if (message.type === "done") link?.close()
      },
      onClose: () => {
        if (!isCurrent()) return
        stop(answered ? "The search was interrupted." : NO_EXTENSION)
      },
    })
    if (!opened) return stop(NO_EXTENSION)
    link = opened
    opened.send({ type: "search", search: request.search })
  }

  function subscribe(listener: () => void) {
    listeners.add(listener)
    return () => {
      listeners.delete(listener)
    }
  }

  /** Switching a quote off also forgets its search. */
  function setOn(quoteId: string, on: boolean) {
    const next = new Set(snapshot.on)
    if (on) next.add(quoteId)
    else next.delete(quoteId)
    if (!on && snapshot.run?.quote.id === quoteId) {
      drop()
      publish({ on: next, run: null })
      return
    }
    publish({ on: next })
  }

  function showPage(page: SpotQuotePage | null) {
    publish({ page })
  }

  const getSnapshot = () => snapshot

  return { subscribe, getSnapshot, search, setOn, showPage }
}

export const spotSearch = createSpotSearchStore()
