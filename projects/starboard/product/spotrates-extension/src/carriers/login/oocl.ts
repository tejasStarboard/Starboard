import {
  decodeJwtPayload,
  isUnexpiredJwt,
  readJwtLoginTime,
} from "@/carriers/login/jwt"
import {
  checkOoclAccountSession,
  signOutOoclFromPage,
} from "@/carriers/login/oocl-account"
import {
  defineCarrierLoginExtension,
  type CarrierLoginSnapshot,
} from "@/carriers/login/types"

const OOCL_ACCESS_TOKEN_COOKIE = "access_token"
const OOCL_LOGIN_STORAGE_KEYS = ["user", "userStore", "decodeUser"] as const

export const ooclLoginExtension = defineCarrierLoginExtension({
  id: "oocl",
  logoutUrl: "https://freightsmart.oocl.com/api/admin/keycloak/sso/logout",
  readLoginFromPage: readOoclLoginFromPage,
  checkSessionFromPage: checkOoclSessionFromPage,
  signOutFromPage: signOutOoclFromPage,
  clearLoginFromPage: clearOoclLoginFromPage,
  isSignedInFromCookies: (cookies) =>
    parseOoclLoginFromCookies(cookies).signedIn,
})

export function parseOoclLoginFromCookies(
  cookies: ReadonlyArray<{ name: string; value: string }>,
  now = Date.now()
): CarrierLoginSnapshot {
  const accessToken = cookieValue(cookies, OOCL_ACCESS_TOKEN_COOKIE)
  const payload = decodeJwtPayload(accessToken)

  if (accessToken) {
    const signedIn = isUnexpiredJwt(payload, now)
    return {
      signedIn,
      lastLoginAt: signedIn ? readJwtLoginTime(payload) : null,
    }
  }

  return {
    signedIn: false,
    lastLoginAt: null,
  }
}

function readOoclLoginFromPage(): CarrierLoginSnapshot {
  return parseOoclLoginFromCookies(readDocumentCookies())
}

async function checkOoclSessionFromPage(): Promise<CarrierLoginSnapshot> {
  return checkOoclAccountSession(readOoclLoginFromPage())
}

function clearOoclLoginFromPage(): void {
  for (const key of OOCL_LOGIN_STORAGE_KEYS) {
    window.localStorage.removeItem(key)
    window.sessionStorage.removeItem(key)
  }
}

function readDocumentCookies(): Array<{ name: string; value: string }> {
  if (!document.cookie) {
    return []
  }

  return document.cookie.split(";").flatMap((part) => {
    const trimmed = part.trim()
    if (!trimmed) {
      return []
    }

    const separator = trimmed.indexOf("=")
    const name = separator === -1 ? trimmed : trimmed.slice(0, separator)
    const raw = separator === -1 ? "" : trimmed.slice(separator + 1)
    return [{ name, value: decodeCookieValue(raw) }]
  })
}

function cookieValue(
  cookies: ReadonlyArray<{ name: string; value: string }>,
  name: string
): string | null {
  const cookie = cookies.find((item) => item.name === name)
  return cookie?.value ? cookie.value : null
}

function decodeCookieValue(value: string): string {
  try {
    return decodeURIComponent(value)
  } catch {
    return value
  }
}
