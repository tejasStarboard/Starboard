import type { Carrier } from "@/carriers/catalog"

export async function queryCarrierTabs(carrier: Carrier) {
  return chrome.tabs.query({
    url: carrier.hostSuffixes.flatMap((suffix) => [
      `https://${suffix}/*`,
      `https://*.${suffix}/*`,
    ]),
  })
}

export function waitForTabComplete(tabId: number): Promise<void> {
  return new Promise((resolve) => {
    const timeout = setTimeout(() => {
      chrome.tabs.onUpdated.removeListener(listener)
      resolve()
    }, 8000)

    function listener(updatedTabId: number, info: { status?: string }): void {
      if (updatedTabId === tabId && info.status === "complete") {
        clearTimeout(timeout)
        chrome.tabs.onUpdated.removeListener(listener)
        resolve()
      }
    }

    chrome.tabs.onUpdated.addListener(listener)
  })
}
