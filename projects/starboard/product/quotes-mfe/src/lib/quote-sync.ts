import type { SpotQuoteInputs } from "@workspace/quotes/spot-link"

import { openSpotLink, type SpotLink } from "@/lib/spot-rate-link"
import { containerLoads, portCode, type SpotLane } from "@/lib/spot-rate-search"

const SETTING_KEY = "starboard.spotRates.syncQuote"

export type SyncedLane = SpotLane & {
  serviceMode: string
  spot: SpotQuoteInputs["spot"]
}

/** What the extension's form needs from a lane; `null` when it cannot use it. */
export async function buildQuoteInputs(
  quoteId: string,
  lane: SyncedLane,
  lookUp = portCode
): Promise<SpotQuoteInputs | null> {
  // The extension quotes full containers only.
  if (lane.serviceMode !== "fcl") return null
  const [originCode, destinationCode] = await Promise.all([
    lookUp(lane.origin),
    lookUp(lane.destination),
  ])
  return {
    quoteId,
    originCode: originCode ?? "",
    destinationCode: destinationCode ?? "",
    containers: containerLoads(lane.containers),
    spot: lane.spot,
  }
}

/** A link that lived this long was dropped, not refused, so it is reopened. */
const REOPEN_AFTER_MS = 5_000

/**
 * Keeps the extension told about the quote on screen, while the person wants
 * that. The choice is remembered in this browser and starts on.
 */
export function createQuoteSync(
  deps: {
    openLink: typeof openSpotLink
    storage: () => Pick<Storage, "getItem" | "setItem">
  } = { openLink: openSpotLink, storage: () => window.localStorage }
) {
  const listeners = new Set<() => void>()
  /** `undefined` while no quote is on screen. */
  let current: SpotQuoteInputs | null | undefined
  /** Stays open with the quote, so the extension can answer back. */
  let link: SpotLink | null = null
  let enable: ((etd: string) => void) | null = null

  function isOn() {
    return deps.storage().getItem(SETTING_KEY) !== "off"
  }

  function connect() {
    const openedAt = Date.now()
    const opened = deps.openLink({
      onMessage: (message) => {
        if (message.type !== "enable-spot") return
        if (message.quoteId === current?.quoteId) enable?.(message.etd)
      },
      onClose: () => {
        if (link !== opened) return
        link = null
        if (Date.now() - openedAt > REOPEN_AFTER_MS) setTimeout(send, 1_000)
      },
    })
    link = opened
    return opened
  }

  /** Tells the extension what it may show now. */
  function send() {
    if (current === undefined) return
    const open = link ?? connect()
    open?.send({ type: "quote-inputs", quote: isOn() ? current : null })
  }

  function show(inputs: SpotQuoteInputs | null) {
    current = inputs
    send()
  }

  /** The extension checks the tab's address, so nothing needs sending. */
  function leave() {
    current = undefined
    link?.close()
    link = null
  }

  /** What to do when the panel asks for spot rates on the quote on screen. */
  function onEnable(handler: ((etd: string) => void) | null) {
    enable = handler
  }

  function setOn(on: boolean) {
    deps.storage().setItem(SETTING_KEY, on ? "on" : "off")
    for (const listener of listeners) listener()
    send()
  }

  function subscribe(listener: () => void) {
    listeners.add(listener)
    return () => {
      listeners.delete(listener)
    }
  }

  return { isOn, setOn, subscribe, show, send, leave, onEnable }
}

export const quoteSync = createQuoteSync()
