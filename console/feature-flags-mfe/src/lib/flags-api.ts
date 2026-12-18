export type FlagDefinition = {
  key: string
  enabled: boolean
  description?: string
  percentage?: number
  allowUserIds?: string[]
  attributeRules?: Array<{
    attribute: string
    operator: "eq" | "contains"
    value: string
  }>
}

async function readError(res: Response): Promise<string> {
  try {
    const body = (await res.json()) as { error?: string }
    if (body.error) return body.error
  } catch {
    // ignore
  }
  return res.statusText || `HTTP ${res.status}`
}

export async function listFlags(): Promise<FlagDefinition[]> {
  const res = await fetch("/flags/flags", { credentials: "include" })
  if (!res.ok) throw new Error(await readError(res))
  const body = (await res.json()) as { flags: FlagDefinition[] }
  return body.flags
}

export async function upsertFlag(
  flag: FlagDefinition
): Promise<FlagDefinition> {
  const res = await fetch(`/flags/flags/${encodeURIComponent(flag.key)}`, {
    method: "PUT",
    credentials: "include",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(flag),
  })
  if (!res.ok) throw new Error(await readError(res))
  return (await res.json()) as FlagDefinition
}

export async function deleteFlag(key: string): Promise<void> {
  const res = await fetch(`/flags/flags/${encodeURIComponent(key)}`, {
    method: "DELETE",
    credentials: "include",
  })
  if (!res.ok && res.status !== 204) throw new Error(await readError(res))
}

export async function getOverride(
  key: string,
  orgId: string
): Promise<{ enabled: boolean } | null> {
  const res = await fetch(
    `/flags/flags/${encodeURIComponent(key)}/overrides?orgId=${encodeURIComponent(orgId)}`,
    { credentials: "include" }
  )
  if (!res.ok) throw new Error(await readError(res))
  const body = (await res.json()) as {
    override: { enabled: boolean } | null
  }
  return body.override
}

export async function upsertOverride(input: {
  key: string
  orgId: string
  enabled: boolean
}): Promise<void> {
  const res = await fetch(
    `/flags/flags/${encodeURIComponent(input.key)}/overrides`,
    {
      method: "PUT",
      credentials: "include",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ orgId: input.orgId, enabled: input.enabled }),
    }
  )
  if (!res.ok) throw new Error(await readError(res))
}

export async function deleteOverride(
  key: string,
  orgId: string
): Promise<void> {
  const res = await fetch(
    `/flags/flags/${encodeURIComponent(key)}/overrides?orgId=${encodeURIComponent(orgId)}`,
    { method: "DELETE", credentials: "include" }
  )
  if (!res.ok && res.status !== 204) throw new Error(await readError(res))
}
