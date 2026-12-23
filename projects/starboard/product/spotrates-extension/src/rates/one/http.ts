const ONE_API = "https://ecomm.one-line.com/api/v2"
const ONE_ACCESS_TOKEN_COOKIE = "accessToken"

export type OnePageSession = {
  accessToken: string
}

export function readOnePageSession(): OnePageSession {
  const host = window.location.hostname.toLowerCase()
  if (host !== "one-line.com" && !host.endsWith(".one-line.com")) {
    throw new Error("Sign in to ONE to get rates.")
  }
  if (host === "auth.one-line.com") {
    throw new Error("Sign in to ONE to get rates.")
  }

  const accessToken = readCookie(ONE_ACCESS_TOKEN_COOKIE)
  if (!accessToken) {
    throw new Error("Sign in to ONE to get rates.")
  }

  return { accessToken }
}

export async function oneGet(
  session: OnePageSession,
  path: string,
  query?: Record<string, string>
): Promise<unknown> {
  const url = new URL(`${ONE_API}${path}`)
  if (query) {
    for (const [key, value] of Object.entries(query)) {
      url.searchParams.set(key, value)
    }
  }
  return oneRequest(session, url.toString(), { method: "GET" })
}

export async function onePost(
  session: OnePageSession,
  path: string,
  body: unknown
): Promise<unknown> {
  return oneRequest(session, `${ONE_API}${path}`, {
    method: "POST",
    body: JSON.stringify(body),
  })
}

async function oneRequest(
  session: OnePageSession,
  url: string,
  init: { method: "GET" | "POST"; body?: string }
): Promise<unknown> {
  const response = await fetch(url, {
    method: init.method,
    credentials: "include",
    headers: {
      Accept: "application/json",
      Authorization: `Bearer ${session.accessToken}`,
      ...(init.body ? { "Content-Type": "application/json" } : {}),
    },
    body: init.body,
  })

  if (response.status === 401 || response.status === 403) {
    throw new Error("Sign in to ONE to get rates.")
  }
  if (!response.ok) {
    throw new Error("Could not get rates.")
  }

  return response.json()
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
