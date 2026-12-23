import {
  SPOT_LINK_PORT,
  spotPageMessageSchema,
  type SpotCarrier,
  type SpotExtensionMessage,
  type SpotSearch,
} from "@workspace/quotes/spot-link"

import { readCarrierLoginsFromBrowser } from "@/background/carrier-session"
import { searchFclRates } from "@/background/fcl-rates"
import { getCarrierById, type CarrierId } from "@/carriers/catalog"
import { APP_ORIGINS } from "@/link/app-origin"
import { saveQuoteInputs } from "@/link/quote-inputs"
import { toSpotRate } from "@/link/to-spot-rate"
import { FCL_CONTAINER_TYPES, type ContainerLoad } from "@/quote/containers"
import { searchAllBatches } from "@/rates/fcl/batches"
import { fclRateCarrierIds } from "@/rates/fcl/registry"
import { departureRangeFrom } from "@/rates/fcl/view"

type Send = (message: SpotExtensionMessage) => void

/** The tabs showing a quote, by tab id, so the panel can reach them. */
const quotePages = new Map<number, { quoteId: string; send: Send }>()

/** `false` when the quote's page is not there to be asked. */
export function askQuotePageForSpot(
  tabId: number | undefined,
  quoteId: string,
  etd: string
): boolean {
  const page = tabId === undefined ? undefined : quotePages.get(tabId)
  if (page?.quoteId !== quoteId) return false
  page.send({ type: "enable-spot", quoteId, etd })
  return true
}

/** Lets the quote page share its inputs and ask for carrier rates. */
export function listenForQuotePage() {
  chrome.runtime.onConnectExternal.addListener((port) => {
    const origin = port.sender?.origin ?? ""
    if (port.name !== SPOT_LINK_PORT || !APP_ORIGINS.includes(origin)) {
      port.disconnect()
      return
    }

    let connected = true
    const send: Send = (message) => {
      if (connected) port.postMessage(message)
    }
    port.onDisconnect.addListener(() => {
      connected = false
      const tabId = port.sender?.tab?.id
      if (tabId !== undefined && quotePages.get(tabId)?.send === send) {
        quotePages.delete(tabId)
      }
    })
    port.onMessage.addListener((raw: unknown) => {
      const message = spotPageMessageSchema.safeParse(raw).data
      if (message?.type === "search") {
        void runSearch(message.search, send)
      }
      if (message?.type === "quote-inputs") {
        const tabId = port.sender?.tab?.id
        if (tabId === undefined) return
        saveQuoteInputs(tabId, message.quote)
        if (message.quote) {
          quotePages.set(tabId, { quoteId: message.quote.quoteId, send })
        } else {
          quotePages.delete(tabId)
        }
      }
      if (message?.type === "open-panel") {
        openPanel(port.sender?.tab?.windowId, send)
      }
    })
  })
}

/** Must run without awaiting first, while the page's click still counts. */
function openPanel(windowId: number | undefined, send: Send) {
  if (windowId === undefined) {
    send({ type: "panel", opened: false })
    return
  }
  chrome.sidePanel.open({ windowId }).then(
    () => send({ type: "panel", opened: true }),
    () => send({ type: "panel", opened: false })
  )
}

async function runSearch(search: SpotSearch, send: Send) {
  try {
    const containers = readContainers(search)
    const logins = await readCarrierLoginsFromBrowser()
    const carriers = fclRateCarrierIds()
    const searching = carriers.filter((id) => logins[id]?.signedIn)
    send({
      type: "carriers",
      searching: searching.map(named),
      signedOut: carriers.filter((id) => !logins[id]?.signedIn).map(named),
    })

    // The page covers the same dates the panel first lists.
    const { toDate } = departureRangeFrom(search.etd)
    await Promise.all(
      searching.map(async (carrierId) => {
        try {
          const offers = await searchAllBatches(
            (weekOffset) =>
              searchFclRates({
                carrierId,
                originCode: search.originCode,
                destinationCode: search.destinationCode,
                containers,
                weekOffset,
                etd: search.etd,
              }),
            toDate
          )
          const priced = offers.filter((offer) => offer.status === "priced")
          send({ type: "rates", carrierId, rates: priced.map(toSpotRate) })
        } catch (error) {
          send({ type: "failed", carrierId, message: messageOf(error) })
        }
      })
    )
  } catch (error) {
    send({ type: "failed", carrierId: null, message: messageOf(error) })
  }
  send({ type: "done" })
}

function readContainers(search: SpotSearch): ContainerLoad[] {
  return search.containers.map((container) => {
    const containerType = FCL_CONTAINER_TYPES.find(
      (type) => type === container.containerType
    )
    if (!containerType) {
      throw new Error(`Rates are not offered for ${container.containerType}`)
    }
    return { ...container, containerType }
  })
}

function named(id: CarrierId): SpotCarrier {
  return { id, name: getCarrierById(id).name }
}

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : "Could not get rates."
}
