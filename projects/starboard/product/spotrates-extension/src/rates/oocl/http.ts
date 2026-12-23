const OOCL_HOST = "freightsmart.oocl.com"

export type OoclPageSession = {
  accessToken: string | null
  token: string | null
}

export function readOoclPageSession(): OoclPageSession {
  if (window.location.hostname !== OOCL_HOST) {
    throw new Error("Sign in to OOCL to get rates.")
  }

  const accessToken = readCookie("access_token")
  const token = readCookie("token")
  if (!accessToken && !token) {
    throw new Error("Sign in to OOCL to get rates.")
  }

  return { accessToken, token }
}

export async function ooclFetch(
  session: OoclPageSession,
  path: string,
  body?: unknown
): Promise<Response> {
  return fetch(path, {
    method: body === undefined ? "GET" : "POST",
    headers: {
      Accept: "application/json",
      ...(body === undefined ? {} : { "Content-Type": "application/json" }),
      ...(session.token ? { "X-Auth-Token": session.token } : {}),
      ...(session.accessToken
        ? { Authorization: `Bearer ${session.accessToken}` }
        : {}),
      "request-uuid": crypto.randomUUID(),
      "X-Client-Timestamp": String(Date.now()),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
}

/**
 * From the departure date to eight weeks from today. OOCL rejects a later end,
 * so a departure date past that has no window.
 */
export function ooclSearchWindow(
  etd: string,
  now = new Date()
): {
  startTime: string
  endTime: string
} | null {
  const [year = 0, month = 1, day = 1] = etd.split("-").map(Number)
  const today = new Date(now)
  today.setHours(0, 0, 0, 0)
  const departure = new Date(year, month - 1, day)
  const start = departure > today ? departure : today
  const end = new Date(today)
  end.setDate(end.getDate() + 56)
  end.setHours(23, 59, 59, 0)
  if (start > end) {
    return null
  }
  return {
    startTime: stamp(start, "000"),
    endTime: stamp(end, "000"),
  }
}

function stamp(date: Date, millis: string): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, "0")
  const day = String(date.getDate()).padStart(2, "0")
  const hour = String(date.getHours()).padStart(2, "0")
  const minute = String(date.getMinutes()).padStart(2, "0")
  const second = String(date.getSeconds()).padStart(2, "0")
  return `${year}${month}${day}${hour}${minute}${second}.${millis}`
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
