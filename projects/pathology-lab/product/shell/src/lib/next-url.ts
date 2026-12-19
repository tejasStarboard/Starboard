/** Safe post-auth redirect targets (`?next=`). Blocks open redirects. */
export function isSafeNextUrl(raw: string): boolean {
  const value = raw.trim()
  if (!value) return false

  if (value.startsWith("/") && !value.startsWith("//")) {
    return !value.includes("\\")
  }

  try {
    const url = new URL(value)
    if (url.protocol !== "http:" && url.protocol !== "https:") return false
    return url.hostname === "localhost" || url.hostname === "127.0.0.1"
  } catch {
    return false
  }
}

export function sanitizeNextParam(
  raw: string | null | undefined
): string | undefined {
  if (!raw) return undefined
  return isSafeNextUrl(raw) ? raw.trim() : undefined
}

/** Navigate to `next` when safe; otherwise return false. */
export function assignNextUrl(next: string | undefined): boolean {
  const safe = sanitizeNextParam(next)
  if (!safe) return false
  window.location.assign(safe)
  return true
}
