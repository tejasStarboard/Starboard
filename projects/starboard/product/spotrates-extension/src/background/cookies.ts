import type { Carrier } from "@/carriers/catalog"
import { queryCarrierTabs } from "@/background/tabs"

export async function readCarrierCookies(
  carrier: Carrier
): Promise<chrome.cookies.Cookie[]> {
  const cookies: chrome.cookies.Cookie[] = []
  const seen = new Set<string>()

  for (const query of await cookieQueries(carrier)) {
    for (const cookie of await chrome.cookies.getAll(query)) {
      const key = cookieKey(cookie)
      if (seen.has(key)) {
        continue
      }
      seen.add(key)
      cookies.push(cookie)
    }
  }

  return cookies
}

export async function revokeCarrierCookies(carrier: Carrier) {
  const cookies = await readCarrierCookies(carrier)

  for (const cookie of cookies) {
    await chrome.cookies.remove({
      url: cookieRemovalUrl(cookie),
      name: cookie.name,
      storeId: cookie.storeId,
      ...(cookie.partitionKey ? { partitionKey: cookie.partitionKey } : {}),
    })
  }
}

async function cookieQueries(
  carrier: Carrier
): Promise<chrome.cookies.GetAllDetails[]> {
  const queries: chrome.cookies.GetAllDetails[] = []

  for (const suffix of carrier.hostSuffixes) {
    queries.push({ domain: suffix })
    queries.push({ url: `https://${suffix}/` })
    queries.push({ url: `https://www.${suffix}/` })
  }

  for (const tab of await queryCarrierTabs(carrier)) {
    if (tab.url) {
      queries.push({ url: tab.url })
    }
  }

  return queries
}

function cookieKey(cookie: chrome.cookies.Cookie) {
  return `${cookie.storeId}|${cookie.domain}|${cookie.path}|${cookie.name}`
}

function cookieRemovalUrl(cookie: chrome.cookies.Cookie) {
  const protocol = cookie.secure ? "https:" : "http:"
  const host = cookie.domain.startsWith(".")
    ? cookie.domain.slice(1)
    : cookie.domain
  return `${protocol}//${host}${cookie.path}`
}
