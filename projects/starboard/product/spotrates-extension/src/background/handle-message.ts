import { getCarrierById } from "@/carriers/catalog"
import {
  readCarrierLoginsFromBrowser,
  signOutCarrier,
} from "@/background/carrier-session"
import { searchFclRates } from "@/background/fcl-rates"
import { askQuotePageForSpot } from "@/background/quote-page-link"
import type {
  ExtensionMessage,
  ExtensionResponse,
  PageContext,
} from "@/chrome/messages"

export async function handleMessage(
  message: ExtensionMessage
): Promise<ExtensionResponse> {
  if (message.type === "PING") {
    return { ok: true }
  }

  if (message.type === "OPEN_CARRIER_PORTAL") {
    const carrier = getCarrierById(message.carrierId)
    await chrome.tabs.create({ url: carrier.portalUrl })
    return { ok: true }
  }

  if (message.type === "REVOKE_CARRIER_SESSION") {
    await signOutCarrier(message.carrierId)
    return { ok: true }
  }

  if (message.type === "GET_CARRIER_LOGINS") {
    return { ok: true, logins: await readCarrierLoginsFromBrowser() }
  }

  if (message.type === "SEARCH_FCL_RATES") {
    return {
      ok: true,
      rates: await searchFclRates(
        {
          carrierId: message.carrierId,
          originCode: message.originCode,
          destinationCode: message.destinationCode,
          containers: message.containers,
          weekOffset: message.weekOffset,
          etd: message.etd,
        },
        message.since
      ),
    }
  }

  if (message.type === "ENABLE_QUOTE_SPOT") {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true })
    return askQuotePageForSpot(tab?.id, message.quoteId, message.etd)
      ? { ok: true }
      : { ok: false, error: "Reload the quote page, then try again." }
  }

  const page = await readActivePageContext()
  return { ok: true, page }
}

async function readActivePageContext(): Promise<PageContext | null> {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true })
  if (!tab?.id) {
    return null
  }

  try {
    const response = (await chrome.tabs.sendMessage(tab.id, {
      type: "GET_PAGE_CONTEXT",
    })) as { ok: true; page: PageContext } | undefined
    return response?.page ?? null
  } catch {
    return {
      carrierId: null,
      href: tab.url ?? "",
      title: tab.title ?? "",
    }
  }
}
