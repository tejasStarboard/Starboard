import {
  SIGNED_OUT_LOGIN,
  type CarrierLoginSnapshot,
} from "@/carriers/login/types"

const OOCL_ACCOUNT_PATH = "/api/admin/user/me"
const OOCL_LOGOUT_PATH = "/api/admin/user/logout"
const OOCL_ACCOUNT_HOST = "freightsmart.oocl.com"
const OOCL_SESSION_COOKIES = ["access_token", "token", "keycloak"] as const

export async function checkOoclAccountSession(
  localLogin: CarrierLoginSnapshot
): Promise<CarrierLoginSnapshot> {
  if (window.location.hostname !== OOCL_ACCOUNT_HOST) {
    return localLogin.signedIn ? localLogin : SIGNED_OUT_LOGIN
  }

  const accessToken = readCookie("access_token")
  const token = readCookie("token")

  if (!accessToken && !token) {
    return localLogin.signedIn ? localLogin : SIGNED_OUT_LOGIN
  }

  try {
    const response = await fetch(OOCL_ACCOUNT_PATH, {
      headers: {
        Accept: "application/json",
        ...(token ? { "X-Auth-Token": token } : {}),
        ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
      },
    })

    if (response.ok) {
      return (await hasOoclAccountUser(response))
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

export async function signOutOoclFromPage(): Promise<void> {
  if (window.location.hostname !== OOCL_ACCOUNT_HOST) {
    expireOoclSessionCookies()
    return
  }

  const accessToken = readCookie("access_token")
  const token = readCookie("token")

  try {
    await fetch(OOCL_LOGOUT_PATH, {
      method: "POST",
      headers: {
        Accept: "application/json",
        ...(token ? { "X-Auth-Token": token } : {}),
        ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
      },
    })
  } catch {
    // Cookie cleanup still runs even if the logout request fails.
  }

  expireOoclSessionCookies()
}

async function hasOoclAccountUser(response: Response): Promise<boolean> {
  try {
    const body: unknown = await response.json()
    if (!body || typeof body !== "object" || !("user" in body)) {
      return false
    }

    const user = body.user
    return Boolean(
      user &&
      typeof user === "object" &&
      "id" in user &&
      typeof user.id === "string" &&
      user.id
    )
  } catch {
    return false
  }
}

function expireOoclSessionCookies(): void {
  for (const name of OOCL_SESSION_COOKIES) {
    document.cookie = `${name}=; Max-Age=0; path=/`
    document.cookie = `${name}=; Max-Age=0; path=/; domain=.oocl.com`
    document.cookie = `${name}=; Max-Age=0; path=/; domain=freightsmart.oocl.com`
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
