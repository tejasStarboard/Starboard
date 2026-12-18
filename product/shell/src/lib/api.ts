/** Same-origin fetch through the shell Vite → gateway proxy. */
export async function apiFetch<T>(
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
    const text = await res.text().catch(() => "")
    throw new Error(text || `API ${res.status} ${path}`)
  }

  return (await res.json()) as T
}
