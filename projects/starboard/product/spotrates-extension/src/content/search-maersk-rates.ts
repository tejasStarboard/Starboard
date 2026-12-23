import type { FclRateQuery, FclRateSearchResult } from "@/rates/fcl/types"
import { isFclRateSearchResult } from "@/rates/fcl/types"

const CHANNEL = "spotrates-maersk-rates"
const READY_ATTEMPTS = 20
const READY_TIMEOUT_MS = 250
const SEARCH_TIMEOUT_MS = 30000

export async function searchMaerskRatesOnPage(
  query: FclRateQuery
): Promise<FclRateSearchResult> {
  if (!(await waitForPageWorld())) {
    throw new Error("Could not get rates.")
  }
  return searchViaPageWorld(query)
}

async function waitForPageWorld(): Promise<boolean> {
  for (let attempt = 0; attempt < READY_ATTEMPTS; attempt += 1) {
    if (await pageWorldReady()) {
      return true
    }
    await delay(READY_TIMEOUT_MS)
  }
  return false
}

function pageWorldReady(): Promise<boolean> {
  const id = crypto.randomUUID()
  return new Promise((resolve) => {
    const timeout = window.setTimeout(() => {
      window.removeEventListener("message", onMessage)
      resolve(false)
    }, READY_TIMEOUT_MS)

    function onMessage(event: MessageEvent) {
      if (event.source !== window) {
        return
      }
      const data = event.data as {
        channel?: unknown
        id?: unknown
        ok?: unknown
      }
      if (
        data?.channel !== CHANNEL ||
        data.id !== id ||
        typeof data.ok !== "boolean"
      ) {
        return
      }
      window.clearTimeout(timeout)
      window.removeEventListener("message", onMessage)
      resolve(data.ok === true)
    }

    window.addEventListener("message", onMessage)
    window.postMessage({ channel: CHANNEL, id, type: "ready" }, "*")
  })
}

function searchViaPageWorld(query: FclRateQuery): Promise<FclRateSearchResult> {
  const id = crypto.randomUUID()

  return new Promise((resolve, reject) => {
    const timeout = window.setTimeout(() => {
      window.removeEventListener("message", onMessage)
      reject(new Error("Could not get rates."))
    }, SEARCH_TIMEOUT_MS)

    function onMessage(event: MessageEvent) {
      if (event.source !== window) {
        return
      }
      const data = event.data as {
        channel?: unknown
        id?: unknown
        ok?: unknown
        rates?: unknown
        error?: unknown
      }
      if (
        data?.channel !== CHANNEL ||
        data.id !== id ||
        typeof data.ok !== "boolean"
      ) {
        return
      }

      window.clearTimeout(timeout)
      window.removeEventListener("message", onMessage)

      if (data.ok === true && isFclRateSearchResult(data.rates)) {
        resolve(data.rates)
        return
      }

      reject(
        new Error(
          typeof data.error === "string" ? data.error : "Could not get rates."
        )
      )
    }

    window.addEventListener("message", onMessage)
    window.postMessage({ channel: CHANNEL, id, query }, "*")
  })
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => {
    window.setTimeout(resolve, ms)
  })
}
