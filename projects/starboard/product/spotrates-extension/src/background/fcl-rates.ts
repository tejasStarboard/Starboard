import { getCarrierById, type CarrierId } from "@/carriers/catalog"
import { readCarrierLoginsFromBrowser } from "@/background/carrier-session"
import { queryCarrierTabs, waitForTabComplete } from "@/background/tabs"
import { resolvePlace } from "@/background/fcl-place"
import { createSharedRuns } from "@/background/shared-runs"
import { buildFclRateQuery } from "@/rates/fcl/query"
import { getFclRateAdapter } from "@/rates/fcl/registry"
import type { FclRateSearchResult } from "@/rates/fcl/types"
import { isFclRateSearchResult } from "@/rates/fcl/types"
import type { ContainerLoad } from "@/quote/containers"

const CARRIER_SEARCH_URL: Partial<Record<CarrierId, string>> = {
  maersk: "https://www.maersk.com/book/",
  oocl: "https://freightsmart.oocl.com/",
  one: "https://www.one-line.com/one-ecom/prices/one-quote-booking",
}

type CarrierSearch = {
  carrierId: CarrierId
  originCode: string
  destinationCode: string
  containers: ContainerLoad[]
  weekOffset: number
  etd: string
}

const share = createSharedRuns<FclRateSearchResult>()

/** Asks a carrier once, however many views of it want the answer. */
export function searchFclRates(
  input: CarrierSearch,
  /** How old an earlier answer may be; by default none is reused. */
  since = Date.now()
): Promise<FclRateSearchResult> {
  const key = JSON.stringify([
    input.carrierId,
    input.originCode,
    input.destinationCode,
    input.containers.map((load) => [
      load.containerType,
      load.qty,
      load.weightKg,
    ]),
    input.weekOffset,
    input.etd,
  ])
  return share(key, since, () => askCarrier(input))
}

async function askCarrier(input: CarrierSearch): Promise<FclRateSearchResult> {
  const carrier = getCarrierById(input.carrierId)
  if (!getFclRateAdapter(input.carrierId)) {
    throw new Error("Could not get rates.")
  }

  const logins = await readCarrierLoginsFromBrowser()
  if (!logins[input.carrierId]?.signedIn) {
    throw new Error(`Sign in to ${carrier.name} to get rates.`)
  }

  const [origin, destination] = await Promise.all([
    resolvePlace(input.originCode, "origin"),
    resolvePlace(input.destinationCode, "destination"),
  ])

  const query = buildFclRateQuery({
    origin,
    destination,
    containers: input.containers,
    weekOffset: input.weekOffset,
    etd: input.etd,
  })

  const tabId = await ensureCarrierTab(input.carrierId)
  const response = await sendPageSearch(tabId, query)
  if (!response.ok) {
    throw new Error(response.error)
  }
  return response.rates
}

async function ensureCarrierTab(carrierId: CarrierId): Promise<number> {
  const carrier = getCarrierById(carrierId)
  const tabs = await queryCarrierTabs(carrier)
  for (const tab of tabs) {
    if (tab.id && (await pageSearchReady(tab.id))) {
      return tab.id
    }
  }

  const created = await chrome.tabs.create({
    url: CARRIER_SEARCH_URL[carrierId] ?? carrier.portalUrl,
    active: false,
  })
  if (!created.id) {
    throw new Error("Could not get rates.")
  }
  await waitForTabComplete(created.id)
  if (await waitForPageSearch(created.id)) {
    return created.id
  }
  throw new Error("Could not get rates.")
}

async function waitForPageSearch(tabId: number): Promise<boolean> {
  for (let attempt = 0; attempt < 10; attempt += 1) {
    if (await pageSearchReady(tabId)) {
      return true
    }
    await delay(400)
  }
  return false
}

async function pageSearchReady(tabId: number): Promise<boolean> {
  try {
    const response = (await chrome.tabs.sendMessage(tabId, {
      type: "PING",
    })) as { ok?: unknown } | undefined
    return Boolean(response?.ok)
  } catch {
    return false
  }
}

async function sendPageSearch(
  tabId: number,
  query: ReturnType<typeof buildFclRateQuery>
): Promise<
  { ok: true; rates: FclRateSearchResult } | { ok: false; error: string }
> {
  try {
    const response = (await chrome.tabs.sendMessage(tabId, {
      type: "SEARCH_FCL_RATES_PAGE",
      query,
    })) as
      | { ok: true; rates: unknown }
      | { ok: false; error?: unknown }
      | undefined

    if (response && "ok" in response && response.ok === false) {
      return {
        ok: false,
        error:
          typeof response.error === "string"
            ? response.error
            : "Could not get rates.",
      }
    }

    if (!response?.ok || !isFclRateSearchResult(response.rates)) {
      return { ok: false, error: "Could not get rates." }
    }

    return { ok: true, rates: response.rates }
  } catch {
    return { ok: false, error: "Could not get rates." }
  }
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms)
  })
}
