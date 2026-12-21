import { apiRequest } from "@workspace/api-client"
import type { CrmAccountRecord } from "@workspace/crm"

function queryString(params: Record<string, string | undefined>) {
  const search = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) {
    if (value?.trim()) search.set(key, value.trim())
  }
  const encoded = search.toString()
  return encoded ? `?${encoded}` : ""
}

export async function listCrmAccounts(filters: {
  q?: string
  role?: string
}): Promise<CrmAccountRecord[]> {
  const body = await apiRequest<{ items: CrmAccountRecord[] }>(
    `/api/v1/crm/accounts${queryString(filters)}`
  )
  return body.items
}
