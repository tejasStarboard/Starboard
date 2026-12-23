import {
  SIGNED_OUT_LOGIN,
  type CarrierLoginSnapshot,
} from "@/carriers/login/types"

const ONE_ACCOUNT_URL = "https://ecomm.one-line.com/api/v2/users/me"
const ONE_ACCESS_TOKEN_COOKIE = "accessToken"
const ONE_SESSION_COOKIES = [
  "accessToken",
  "refreshToken",
  "expiresAt",
  "expiresRefreshAt",
  "okta_user_id",
  "loginType",
  "AIC_SSO_USER",
] as const

export async function checkOneAccountSession(
  localLogin: CarrierLoginSnapshot
): Promise<CarrierLoginSnapshot> {
  const accessToken = readCookie(ONE_ACCESS_TOKEN_COOKIE)
  if (!accessToken) {
    return localLogin.signedIn ? localLogin : SIGNED_OUT_LOGIN
  }

  try {
    const response = await fetch(ONE_ACCOUNT_URL, {
      credentials: "include",
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${accessToken}`,
      },
    })

    if (response.ok) {
      return (await hasOneAccountUser(response))
        ? {
            signedIn: true,
            lastLoginAt: localLogin.lastLoginAt,
          }
        : SIGNED_OUT_LOGIN
    }

    if (response.status === 401 || response.status === 403) {
      return SIGNED_OUT_LOGIN
    }

    return localLogin
  } catch {
    return localLogin
  }
}

export async function signOutOneFromPage(): Promise<void> {
  expireOneSessionCookies()
}

async function hasOneAccountUser(response: Response): Promise<boolean> {
  try {
    const body: unknown = await response.json()
    return Boolean(
      body &&
      typeof body === "object" &&
      "userId" in body &&
      typeof body.userId === "string" &&
      body.userId
    )
  } catch {
    return false
  }
}

function expireOneSessionCookies(): void {
  for (const name of ONE_SESSION_COOKIES) {
    document.cookie = `${name}=; Max-Age=0; path=/`
    document.cookie = `${name}=; Max-Age=0; path=/; domain=.one-line.com`
    document.cookie = `${name}=; Max-Age=0; path=/; domain=www.one-line.com`
    document.cookie = `${name}=; Max-Age=0; path=/; domain=one-line.com`
  }
}

function readCookie(name: string): string | null {
  if (!document.cookie) {
    return null
  }

  for (const part of document.cookie.split(";")) {
    const trimmed = part.trim()
    const separator = trimmed.indexOf("=")
    const cookieName = separator === -1 ? trimmed : trimmed.slice(0, separator)
    if (cookieName !== name) {
      continue
    }

    const raw = separator === -1 ? "" : trimmed.slice(separator + 1)
    if (!raw) {
      return null
    }

    try {
      return decodeURIComponent(raw)
    } catch {
      return raw
    }
  }

  return null
}
