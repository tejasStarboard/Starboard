import { useDebouncedValue } from "@workspace/shell-kit"
import { useEffect, useLayoutEffect, useRef, useSyncExternalStore } from "react"

import { buildQuoteInputs, quoteSync, type SyncedLane } from "@/lib/quote-sync"

/** The saved "sync quote to extension" choice. */
export function useQuoteSyncSetting() {
  const on = useSyncExternalStore(quoteSync.subscribe, quoteSync.isOn)
  return [on, quoteSync.setOn] as const
}

/**
 * Shares the lane on screen with the extension as it changes, and lets the
 * panel ask for spot rates on it.
 */
export function useQuoteSync(
  quoteId: string,
  lane: SyncedLane,
  onEnable: (etd: string) => void
) {
  const latest = useRef(onEnable)
  useLayoutEffect(() => {
    latest.current = onEnable
  })
  useEffect(() => {
    quoteSync.onEnable((etd) => latest.current(etd))
    return () => quoteSync.onEnable(null)
  }, [])

  // Typing a weight should not send a message per key.
  const settled = useDebouncedValue(JSON.stringify(lane), 400)

  useEffect(() => {
    let stale = false
    void buildQuoteInputs(quoteId, JSON.parse(settled) as SyncedLane)
      .then((inputs) => {
        if (!stale) quoteSync.show(inputs)
      })
      // A failed port lookup keeps what the extension already has.
      .catch(() => {})
    return () => {
      stale = true
    }
  }, [quoteId, settled])

  useEffect(() => {
    // Catches an extension installed or reloaded while the quote was open.
    const again = () => {
      if (document.visibilityState === "visible") quoteSync.send()
    }
    window.addEventListener("focus", again)
    document.addEventListener("visibilitychange", again)
    return () => {
      window.removeEventListener("focus", again)
      document.removeEventListener("visibilitychange", again)
      quoteSync.leave()
    }
  }, [quoteId])
}
