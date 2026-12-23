export function decodeJwtPayload(
  token: string | null
): Record<string, unknown> | null {
  if (!token) {
    return null
  }

  const parts = token.split(".")
  if (parts.length < 2 || !parts[1]) {
    return null
  }

  try {
    const padded = parts[1].replace(/-/g, "+").replace(/_/g, "/")
    const padLength = (4 - (padded.length % 4)) % 4
    const json = globalThis.atob(padded.padEnd(padded.length + padLength, "="))
    const parsed: unknown = JSON.parse(json)
    if (!parsed || typeof parsed !== "object") {
      return null
    }
    return parsed as Record<string, unknown>
  } catch {
    return null
  }
}

export function unixSeconds(value: unknown): number | null {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return null
  }
  if (value < 1_000_000_000 || value > 10_000_000_000) {
    return null
  }
  return value
}

export function unixSecondsToIso(value: unknown): string | null {
  const seconds = unixSeconds(value)
  if (seconds === null) {
    return null
  }
  return new Date(seconds * 1000).toISOString()
}

export function readJwtLoginTime(
  payload: Record<string, unknown> | null
): string | null {
  if (!payload) {
    return null
  }
  return unixSecondsToIso(payload.auth_time) ?? unixSecondsToIso(payload.iat)
}

export function isUnexpiredJwt(
  payload: Record<string, unknown> | null,
  now: number
): boolean {
  const exp = unixSeconds(payload?.exp)
  return exp !== null && exp * 1000 > now
}

export function latestIso(
  left: string | null,
  right: string | null
): string | null {
  if (!left) {
    return right
  }
  if (!right) {
    return left
  }
  return Date.parse(right) > Date.parse(left) ? right : left
}
