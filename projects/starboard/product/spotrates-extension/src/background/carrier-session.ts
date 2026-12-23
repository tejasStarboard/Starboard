import { CARRIERS, getCarrierById, type CarrierId } from "@/carriers/catalog"
import { getCarrierLoginExtension } from "@/carriers/login/registry"
import {
  isCarrierLoginSnapshot,
  type CarrierLoginSnapshot,
} from "@/carriers/login/types"
import {
  markCarrierSignedIn,
  markCarrierSignedOut,
  readCarrierLogins,
} from "@/carriers/session-store"
import { readCarrierCookies, revokeCarrierCookies } from "@/background/cookies"
import { queryCarrierTabs, waitForTabComplete } from "@/background/tabs"

export async function readCarrierLoginsFromBrowser(): Promise<
  Partial<Record<CarrierId, CarrierLoginSnapshot>>
> {
  const logins: Partial<Record<CarrierId, CarrierLoginSnapshot>> = {}
  for (const carrier of CARRIERS) {
    logins[carrier.id] = await readCarrierLogin(carrier.id)
  }
  return logins
}

export async function signOutCarrier(carrierId: CarrierId) {
  const carrier = getCarrierById(carrierId)
  const extension = getCarrierLoginExtension(carrierId)
  const tabs = await queryCarrierTabs(carrier)

  for (const tab of tabs) {
    if (!tab.id) {
      continue
    }
    try {
      await chrome.tabs.sendMessage(tab.id, { type: "CLEAR_CARRIER_LOGIN" })
    } catch {
      continue
    }
  }

  await revokeCarrierCookies(carrier)
  await markCarrierSignedOut(carrierId)

  for (const tab of tabs) {
    if (!tab.id) {
      continue
    }
    if (extension.logoutUrl) {
      await chrome.tabs.update(tab.id, { url: extension.logoutUrl })
    } else {
      await chrome.tabs.reload(tab.id)
    }
    await waitForTabComplete(tab.id)
  }

  await revokeCarrierCookies(carrier)
}

async function readCarrierLogin(
  carrierId: CarrierId
): Promise<CarrierLoginSnapshot> {
  const carrier = getCarrierById(carrierId)
  const extension = getCarrierLoginExtension(carrierId)
  const pageLogin = await readLoginFromOpenTabs(carrierId)
  const cookieSignedIn = extension.isSignedInFromCookies(
    await readCarrierCookies(carrier)
  )
  const signedIn =
    pageLogin.responded && extension.checkSessionFromPage
      ? pageLogin.login.signedIn
      : pageLogin.login.signedIn || cookieSignedIn

  if (!signedIn) {
    await markCarrierSignedOut(carrierId)
    return { signedIn: false, lastLoginAt: null }
  }

  const lastLoginAt =
    pageLogin.login.lastLoginAt ??
    (await readCarrierLogins())[carrierId] ??
    null
  if (pageLogin.login.lastLoginAt) {
    await markCarrierSignedIn(carrierId, new Date(pageLogin.login.lastLoginAt))
  }

  return { signedIn: true, lastLoginAt }
}

async function readLoginFromOpenTabs(carrierId: CarrierId): Promise<{
  responded: boolean
  login: CarrierLoginSnapshot
}> {
  const tabs = await queryCarrierTabs(getCarrierById(carrierId))

  let responded = false
  let signedIn = false
  let lastLoginAt: string | null = null

  for (const tab of tabs) {
    if (!tab.id) {
      continue
    }

    try {
      const response = (await chrome.tabs.sendMessage(tab.id, {
        type: "GET_CARRIER_LOGIN",
      })) as { ok?: unknown; login?: unknown } | undefined
      if (!response?.ok || !isCarrierLoginSnapshot(response.login)) {
        continue
      }

      responded = true
      signedIn = signedIn || response.login.signedIn
      if (response.login.lastLoginAt) {
        lastLoginAt = response.login.lastLoginAt
      }
    } catch {
      continue
    }
  }

  return {
    responded,
    login: { signedIn, lastLoginAt: signedIn ? lastLoginAt : null },
  }
}
