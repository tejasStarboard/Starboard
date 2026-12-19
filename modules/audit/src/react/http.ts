async function errorMessage(res: Response, path: string): Promise<string> {
  const text = await res.text().catch(() => "")
  if (!text) return `Request failed (${res.status})`
  try {
    const body = JSON.parse(text) as { message?: string; error?: string }
    return body.message ?? body.error ?? text
  } catch {
    return text || `API ${res.status} ${path}`
  }
}

/** Browser fetch used by audit React hooks. Avoids a cycle with api-client. */
export async function auditRequest<T>(
  path: string,
  init?: RequestInit
): Promise<T> {
  const headers = new Headers(init?.headers)
  if (init?.body && !headers.has("content-type")) {
    headers.set("content-type", "application/json")
  }
  const res = await fetch(path, {
    ...init,
    headers,
    credentials: "include",
  })
  if (!res.ok) {
    throw new Error(await errorMessage(res, path))
  }
  if (res.status === 204) return undefined as T
  const text = await res.text()
  if (!text) return undefined as T
  return JSON.parse(text) as T
}
