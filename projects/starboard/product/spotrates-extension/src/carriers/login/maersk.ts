import {
  decodeJwtPayload,
  isUnexpiredJwt,
  readJwtLoginTime,
} from "@/carriers/login/jwt"
import { checkMaerskAccountSession } from "@/carriers/login/maersk-account"
import {
  defineCarrierLoginExtension,
  type CarrierLoginSnapshot,
} from "@/carriers/login/types"

const MAERSK_ID_TOKEN_KEYS = ["[iam]id_token", "frJwt"] as const
const MAERSK_ACCESS_TOKEN_KEYS = ["[iam]access_token"] as const
const MAERSK_REFRESH_TOKEN_KEYS = ["[iam]refresh_token"] as const
const MAERSK_LOGIN_STORAGE_KEYS = [
  "[iam]id_token",
  "[iam]access_token",
  "[iam]refresh_token",
  "[iam]token_type",
  "[iam]expiry_date",
  "[iam]realm",
  "[iam]userSessionInfo",
  "frJwt",
  "logged-in",
  "personId",
  "customerCode",
] as const

export const maerskLoginExtension = defineCarrierLoginExtension({
  id: "maersk",
  logoutUrl: "https://www.maersk.com/logoff",
  readLoginFromPage: readMaerskLoginFromPage,
  checkSessionFromPage: checkMaerskSessionFromPage,
  clearLoginFromPage: clearMaerskLoginFromPage,
  isSignedInFromCookies: (cookies) =>
    cookies.some(
      (cookie) => cookie.name === "maerskUser" && Boolean(cookie.value)
    ),
})

export function parseMaerskLoginFromStorage(
  storage: Pick<Storage, "getItem">,
  now = Date.now()
): CarrierLoginSnapshot {
  const idToken = firstStorageValue(storage, MAERSK_ID_TOKEN_KEYS)
  const accessToken = firstStorageValue(storage, MAERSK_ACCESS_TOKEN_KEYS)
  const refreshToken = firstStorageValue(storage, MAERSK_REFRESH_TOKEN_KEYS)
  const loggedIn = storage.getItem("logged-in") === "true"

  const lastLoginAt =
    readJwtLoginTime(decodeJwtPayload(idToken)) ??
    readJwtLoginTime(decodeJwtPayload(accessToken)) ??
    readJwtLoginTime(decodeJwtPayload(refreshToken))

  const signedIn =
    loggedIn ||
    isUnexpiredJwt(decodeJwtPayload(refreshToken), now) ||
    isUnexpiredJwt(decodeJwtPayload(accessToken), now) ||
    isUnexpiredJwt(decodeJwtPayload(idToken), now)

  return {
    signedIn,
    lastLoginAt: signedIn ? lastLoginAt : null,
  }
}

function readMaerskLoginFromPage(): CarrierLoginSnapshot {
  return parseMaerskLoginFromStorage(window.localStorage)
}

async function checkMaerskSessionFromPage(): Promise<CarrierLoginSnapshot> {
  return checkMaerskAccountSession(
    window.localStorage,
    readMaerskLoginFromPage()
  )
}

function clearMaerskLoginFromPage(): void {
  for (const key of MAERSK_LOGIN_STORAGE_KEYS) {
    window.localStorage.removeItem(key)
    window.sessionStorage.removeItem(key)
  }
}

function firstStorageValue(
  storage: Pick<Storage, "getItem">,
  keys: readonly string[]
): string | null {
  for (const key of keys) {
    const value = storage.getItem(key)
    if (value) {
      return value
    }
  }
  return null
}
