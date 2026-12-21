import { apiRequest } from "@workspace/api-client"
import type { CrmAccountRecord, CrmRateRequestRecord } from "@workspace/crm"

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

export async function listQuoteRateRequests(
  quoteId: string
): Promise<CrmRateRequestRecord[]> {
  const body = await apiRequest<{ items: CrmRateRequestRecord[] }>(
    `/api/v1/crm/rate-requests${queryString({ quoteId })}`
  )
  return body.items
}

export async function createQuoteRateRequest(input: {
  name: string
  accountId?: string | null
  quoteId: string
  status?: string
  details?: Record<string, unknown>
}): Promise<CrmRateRequestRecord> {
  return apiRequest<CrmRateRequestRecord>("/api/v1/crm/rate-requests", {
    method: "POST",
    body: JSON.stringify(input),
  })
}

export async function logRateRequestCall(rateRequestId: string) {
  return apiRequest("/api/v1/crm/activities", {
    method: "POST",
    body: JSON.stringify({
      kind: "call",
      subject: "Vendor call",
      parentKind: "rate_request",
      parentId: rateRequestId,
    }),
  })
}

export async function receiveQuoteRateRequest(
  id: string,
  buyAmount: string
): Promise<CrmRateRequestRecord> {
  return apiRequest<CrmRateRequestRecord>(
    `/api/v1/crm/rate-requests/${id}/receive`,
    {
      method: "POST",
      body: JSON.stringify({ buyAmount }),
    }
  )
}

export type AppliedRateOption = {
  kind: "sourced"
  label: string
  vendorCompanyId: string | null
  vendorNameSnapshot: string | null
  carrierName: string | null
  origin: string | null
  destination: string | null
  currency: string
  charges: Array<{
    name: string
    kind: string
    buyAmount: string
    currency: string
    quantity: string
    unit: string | null
    calcMethod: string
    isBaseFreight: boolean
  }>
  buyAmount: string | null
  equipment: string | null
}

export async function applyQuoteRateRequest(
  id: string,
  quoteId: string
): Promise<{ request: CrmRateRequestRecord; option: AppliedRateOption }> {
  return apiRequest(`/api/v1/crm/rate-requests/${id}/apply-to-quote`, {
    method: "POST",
    body: JSON.stringify({ quoteId }),
  })
}
