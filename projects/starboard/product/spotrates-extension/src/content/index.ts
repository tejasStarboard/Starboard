import { getCarrierByHostname } from "@/carriers/catalog"
import { getCarrierLoginExtension } from "@/carriers/login/registry"
import { SIGNED_OUT_LOGIN } from "@/carriers/login/types"
import { isPageRateSearchMessage, type PageContext } from "@/chrome/messages"
import { getFclRateAdapter } from "@/rates/fcl/registry"
import { searchMaerskRatesOnPage } from "@/content/search-maersk-rates"

function readPageContext(): PageContext {
  const carrier = getCarrierByHostname(window.location.hostname)
  return {
    carrierId: carrier?.id ?? null,
    href: window.location.href,
    title: document.title,
  }
}

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (!message || typeof message !== "object" || !("type" in message)) {
    return undefined
  }

  if (message.type === "PING" || message.type === "GET_PAGE_CONTEXT") {
    sendResponse({ ok: true, page: readPageContext() })
  }

  if (message.type === "GET_CARRIER_LOGIN") {
    void readCarrierLogin().then((login) => {
      sendResponse({ ok: true, login })
    })
    return true
  }

  if (message.type === "CLEAR_CARRIER_LOGIN") {
    void clearCarrierLogin().then(() => {
      sendResponse({ ok: true })
    })
    return true
  }

  if (isPageRateSearchMessage(message)) {
    void searchRatesOnPage(message.query).then(sendResponse)
    return true
  }

  return undefined
})

async function searchRatesOnPage(
  query: Parameters<typeof searchMaerskRatesOnPage>[0]
) {
  const carrier = getCarrierByHostname(window.location.hostname)
  if (!carrier || !getFclRateAdapter(carrier.id)) {
    return { ok: false, error: "Could not get rates." }
  }

  try {
    const rates =
      carrier.id === "maersk"
        ? await searchMaerskRatesOnPage(query)
        : await getFclRateAdapter(carrier.id)!.searchFromPage(query)
    return { ok: true, rates }
  } catch (caught: unknown) {
    return {
      ok: false,
      error: caught instanceof Error ? caught.message : "Could not get rates.",
    }
  }
}

async function clearCarrierLogin() {
  const carrier = getCarrierByHostname(window.location.hostname)
  const extension = carrier ? getCarrierLoginExtension(carrier.id) : null
  if (!extension) {
    return
  }

  if (extension.signOutFromPage) {
    await extension.signOutFromPage()
  }

  extension.clearLoginFromPage()
}

async function readCarrierLogin() {
  const carrier = getCarrierByHostname(window.location.hostname)
  const extension = carrier ? getCarrierLoginExtension(carrier.id) : null
  if (!extension) {
    return SIGNED_OUT_LOGIN
  }

  if (extension.checkSessionFromPage) {
    return extension.checkSessionFromPage()
  }

  return extension.readLoginFromPage()
}
