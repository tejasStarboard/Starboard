import { apiRequest } from "@workspace/api-client"
import type {
  CrmAccountRecord,
  CrmActivityRecord,
  CrmCampaignMemberRecord,
  CrmCampaignRecord,
  CrmCaseRecord,
  CrmContactRecord,
  CrmLeadRecord,
  CrmOpportunityRecord,
  CrmRateRequestRecord,
  CrmSearchHit,
} from "@workspace/crm"

export type CrmWrite = Record<string, unknown>

export type CrmListFilters = {
  q?: string
  status?: string
  role?: string
  accountId?: string
  parentKind?: string
  parentId?: string
  quoteId?: string
}

function queryString(params: CrmListFilters) {
  const search = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) {
    if (value?.trim()) search.set(key, value.trim())
  }
  const encoded = search.toString()
  return encoded ? `?${encoded}` : ""
}

async function listItems<T>(path: string, filters: CrmListFilters = {}) {
  const body = await apiRequest<{ items: T[] }>(
    `/api/v1/crm/${path}${queryString(filters)}`
  )
  return body.items
}

export const listAccounts = (filters?: CrmListFilters) =>
  listItems<CrmAccountRecord>("accounts", filters)
export const getAccount = (id: string) =>
  apiRequest<CrmAccountRecord>(`/api/v1/crm/accounts/${id}`)
export const createAccount = (input: CrmWrite = {}) =>
  apiRequest<CrmAccountRecord>("/api/v1/crm/accounts", {
    method: "POST",
    body: JSON.stringify(input),
  })
export const updateAccount = (id: string, input: CrmWrite) =>
  apiRequest<CrmAccountRecord>(`/api/v1/crm/accounts/${id}`, {
    method: "PUT",
    body: JSON.stringify(input),
  })
export const deactivateAccount = (id: string) =>
  apiRequest<{ ok: true }>(`/api/v1/crm/accounts/${id}`, { method: "DELETE" })

export const listContacts = (filters?: CrmListFilters) =>
  listItems<CrmContactRecord>("contacts", filters)
export const getContact = (id: string) =>
  apiRequest<CrmContactRecord>(`/api/v1/crm/contacts/${id}`)
export const createContact = (input: CrmWrite = {}) =>
  apiRequest<CrmContactRecord>("/api/v1/crm/contacts", {
    method: "POST",
    body: JSON.stringify(input),
  })
export const updateContact = (id: string, input: CrmWrite) =>
  apiRequest<CrmContactRecord>(`/api/v1/crm/contacts/${id}`, {
    method: "PUT",
    body: JSON.stringify(input),
  })
export const deactivateContact = (id: string) =>
  apiRequest<{ ok: true }>(`/api/v1/crm/contacts/${id}`, { method: "DELETE" })

export const listActivities = (filters?: CrmListFilters) =>
  listItems<CrmActivityRecord>("activities", filters)
export const getActivity = (id: string) =>
  apiRequest<CrmActivityRecord>(`/api/v1/crm/activities/${id}`)
export const createActivity = (input: CrmWrite = {}) =>
  apiRequest<CrmActivityRecord>("/api/v1/crm/activities", {
    method: "POST",
    body: JSON.stringify(input),
  })
export const updateActivity = (id: string, input: CrmWrite) =>
  apiRequest<CrmActivityRecord>(`/api/v1/crm/activities/${id}`, {
    method: "PUT",
    body: JSON.stringify(input),
  })
export const deactivateActivity = (id: string) =>
  apiRequest<{ ok: true }>(`/api/v1/crm/activities/${id}`, { method: "DELETE" })

export const listLeads = (filters?: CrmListFilters) =>
  listItems<CrmLeadRecord>("leads", filters)
export const getLead = (id: string) =>
  apiRequest<CrmLeadRecord>(`/api/v1/crm/leads/${id}`)
export const createLead = (input: CrmWrite = {}) =>
  apiRequest<CrmLeadRecord>("/api/v1/crm/leads", {
    method: "POST",
    body: JSON.stringify(input),
  })
export const updateLead = (id: string, input: CrmWrite) =>
  apiRequest<CrmLeadRecord>(`/api/v1/crm/leads/${id}`, {
    method: "PUT",
    body: JSON.stringify(input),
  })
export const deactivateLead = (id: string) =>
  apiRequest<{ ok: true }>(`/api/v1/crm/leads/${id}`, { method: "DELETE" })
export const convertLead = (
  id: string,
  input: {
    accountId?: string | null
    contactId?: string | null
    opportunityName?: string
    createOpportunity?: boolean
  } = {}
) =>
  apiRequest<{
    lead: CrmLeadRecord
    accountId: string
    contactId: string
    opportunityId: string | null
  }>(`/api/v1/crm/leads/${id}/convert`, {
    method: "POST",
    body: JSON.stringify(input),
  })

export const listOpportunities = (filters?: CrmListFilters) =>
  listItems<CrmOpportunityRecord>("opportunities", filters)
export const getOpportunity = (id: string) =>
  apiRequest<CrmOpportunityRecord>(`/api/v1/crm/opportunities/${id}`)
export const createOpportunity = (input: CrmWrite = {}) =>
  apiRequest<CrmOpportunityRecord>("/api/v1/crm/opportunities", {
    method: "POST",
    body: JSON.stringify(input),
  })
export const updateOpportunity = (id: string, input: CrmWrite) =>
  apiRequest<CrmOpportunityRecord>(`/api/v1/crm/opportunities/${id}`, {
    method: "PUT",
    body: JSON.stringify(input),
  })
export const deactivateOpportunity = (id: string) =>
  apiRequest<{ ok: true }>(`/api/v1/crm/opportunities/${id}`, {
    method: "DELETE",
  })
export const createOpportunityQuote = (id: string) =>
  apiRequest<{
    opportunity: CrmOpportunityRecord
    quoteCreate: {
      subject: string
      customerCompanyId: string | null
      customerNameSnapshot: string
      customerEmailSnapshot: string | null
    }
  }>(`/api/v1/crm/opportunities/${id}/create-quote`, { method: "POST" })
export const linkOpportunityQuote = (id: string, quoteId: string) =>
  apiRequest<CrmOpportunityRecord>(
    `/api/v1/crm/opportunities/${id}/link-quote`,
    { method: "POST", body: JSON.stringify({ quoteId }) }
  )

export const listCases = (filters?: CrmListFilters) =>
  listItems<CrmCaseRecord>("cases", filters)
export const getCase = (id: string) =>
  apiRequest<CrmCaseRecord>(`/api/v1/crm/cases/${id}`)
export const createCase = (input: CrmWrite = {}) =>
  apiRequest<CrmCaseRecord>("/api/v1/crm/cases", {
    method: "POST",
    body: JSON.stringify(input),
  })
export const updateCase = (id: string, input: CrmWrite) =>
  apiRequest<CrmCaseRecord>(`/api/v1/crm/cases/${id}`, {
    method: "PUT",
    body: JSON.stringify(input),
  })
export const deactivateCase = (id: string) =>
  apiRequest<{ ok: true }>(`/api/v1/crm/cases/${id}`, { method: "DELETE" })

export const listCampaigns = (filters?: CrmListFilters) =>
  listItems<CrmCampaignRecord>("campaigns", filters)
export const getCampaign = (id: string) =>
  apiRequest<CrmCampaignRecord>(`/api/v1/crm/campaigns/${id}`)
export const createCampaign = (input: CrmWrite = {}) =>
  apiRequest<CrmCampaignRecord>("/api/v1/crm/campaigns", {
    method: "POST",
    body: JSON.stringify(input),
  })
export const updateCampaign = (id: string, input: CrmWrite) =>
  apiRequest<CrmCampaignRecord>(`/api/v1/crm/campaigns/${id}`, {
    method: "PUT",
    body: JSON.stringify(input),
  })
export const deactivateCampaign = (id: string) =>
  apiRequest<{ ok: true }>(`/api/v1/crm/campaigns/${id}`, { method: "DELETE" })
export const listCampaignMembers = (id: string) =>
  listItems<CrmCampaignMemberRecord>(`campaigns/${id}/members`)
export const addCampaignMember = (
  id: string,
  memberKind: string,
  memberId: string
) =>
  apiRequest<CrmCampaignMemberRecord>(`/api/v1/crm/campaigns/${id}/members`, {
    method: "POST",
    body: JSON.stringify({ memberKind, memberId }),
  })
export const removeCampaignMember = (id: string, memberId: string) =>
  apiRequest<{ ok: true }>(`/api/v1/crm/campaigns/${id}/members/${memberId}`, {
    method: "DELETE",
  })

export const listRateRequests = (filters?: CrmListFilters) =>
  listItems<CrmRateRequestRecord>("rate-requests", filters)
export const getRateRequest = (id: string) =>
  apiRequest<CrmRateRequestRecord>(`/api/v1/crm/rate-requests/${id}`)
export const createRateRequest = (input: CrmWrite = {}) =>
  apiRequest<CrmRateRequestRecord>("/api/v1/crm/rate-requests", {
    method: "POST",
    body: JSON.stringify(input),
  })
export const updateRateRequest = (id: string, input: CrmWrite) =>
  apiRequest<CrmRateRequestRecord>(`/api/v1/crm/rate-requests/${id}`, {
    method: "PUT",
    body: JSON.stringify(input),
  })
export const deactivateRateRequest = (id: string) =>
  apiRequest<{ ok: true }>(`/api/v1/crm/rate-requests/${id}`, {
    method: "DELETE",
  })
export const receiveRateRequest = (
  id: string,
  input: {
    buyAmount?: string | null
    currency?: string
    validFrom?: string | null
    validTo?: string | null
    notes?: string | null
  }
) =>
  apiRequest<CrmRateRequestRecord>(`/api/v1/crm/rate-requests/${id}/receive`, {
    method: "POST",
    body: JSON.stringify(input),
  })
export const applyRateRequest = (id: string, quoteId?: string) =>
  apiRequest<{
    request: CrmRateRequestRecord
    option: {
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
  }>(`/api/v1/crm/rate-requests/${id}/apply-to-quote`, {
    method: "POST",
    body: JSON.stringify({ quoteId }),
  })

export async function searchCrm(q: string): Promise<CrmSearchHit[]> {
  const params = new URLSearchParams()
  if (q.trim()) params.set("q", q.trim())
  const body = await apiRequest<{ items: CrmSearchHit[] }>(
    `/api/v1/crm/search${params.size ? `?${params}` : ""}`
  )
  return body.items
}

export async function createQuoteFromPayload(input: {
  subject?: string
  customerCompanyId?: string | null
  customerNameSnapshot?: string
  customerEmailSnapshot?: string | null
}) {
  return apiRequest<{ quote: { id: string } }>("/api/v1/quotes/quotes", {
    method: "POST",
    body: JSON.stringify(input),
  })
}
