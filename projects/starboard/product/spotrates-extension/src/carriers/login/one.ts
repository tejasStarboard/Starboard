import {
  decodeJwtPayload,
  isUnexpiredJwt,
  readJwtLoginTime,
} from "@/carriers/login/jwt"
import {
  checkOneAccountSession,
  signOutOneFromPage,
} from "@/carriers/login/one-account"
import {
  defineCarrierLoginExtension,
  type CarrierLoginSnapshot,
} from "@/carriers/login/types"

const ONE_ID_TOKEN_KEY = "idToken"
const ONE_ACCESS_TOKEN_COOKIE = "accessToken"
const ONE_EXPIRES_AT_COOKIE = "expiresAt"
const ONE_LOGIN_STORAGE_KEYS = ["idToken", "isEmailVerified"] as const
const ONE_OKTA_CLIENT_ID = "aKx0rt9fRDcjsG2PrdeQBLRjQs7cqZin"
const ONE_OKTA_LOGOUT_RETURN_TO =
  "https://www.one-line.com/one-ecom/authorization/o-callback"

export const oneLoginExtension = defineCarrierLoginExtension({
  id: "one",
  logoutUrl: `https://auth.one-line.com/v2/logout?client_id=${ONE_OKTA_CLIENT_ID}&returnTo=${encodeURIComponent(ONE_OKTA_LOGOUT_RETURN_TO)}`,
  readLoginFromPage: readOneLoginFromPage,
  checkSessionFromPage: checkOneSessionFromPage,
  signOutFromPage: signOutOneFromPage,
  clearLoginFromPage: clearOneLoginFromPage,
  isSignedInFromCookies: (cookies) =>
    parseOneLoginFromCookies(cookies).signedIn,
})

export function parseOneLoginFromCookies(
  cookies: ReadonlyArray<{ name: string; value: string }>,
  now = Date.now()
): CarrierLoginSnapshot {
  const accessToken = cookieValue(cookies, ONE_ACCESS_TOKEN_COOKIE)
  const expiresAt = cookieValue(cookies, ONE_EXPIRES_AT_COOKIE)
  const signedIn = Boolean(accessToken) && isFutureExpiry(expiresAt, now)

  return {
    signedIn,
    lastLoginAt: null,
  }
}

export function parseOneLoginFromPage(
  storage: Pick<Storage, "getItem">,
  cookies: ReadonlyArray<{ name: string; value: string }>,
  now = Date.now()
): CarrierLoginSnapshot {
  const idToken = storage.getItem(ONE_ID_TOKEN_KEY)
  const payload = decodeJwtPayload(idToken)
  const cookieLogin = parseOneLoginFromCookies(cookies, now)
  const signedIn = isUnexpiredJwt(payload, now) || cookieLogin.signedIn

  return {
    signedIn,
    lastLoginAt: signedIn ? readJwtLoginTime(payload) : null,
  }
}

function readOneLoginFromPage(): CarrierLoginSnapshot {
  return parseOneLoginFromPage(window.localStorage, readDocumentCookies())
}

async function checkOneSessionFromPage(): Promise<CarrierLoginSnapshot> {
  return checkOneAccountSession(readOneLoginFromPage())
}

function clearOneLoginFromPage(): void {
  for (const key of ONE_LOGIN_STORAGE_KEYS) {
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

function isFutureExpiry(value: string | null, now: number): boolean {
  if (!value) {
    return false
  }

  const parsed = Date.parse(value)
  return Number.isFinite(parsed) && parsed > now
}

function decodeCookieValue(value: string): string {
  try {
    return decodeURIComponent(value)
  } catch {
    return value
  }
}
