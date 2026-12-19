import { auditRequest as apiRequest } from "./http"

export type AuditEvent = {
  id: string
  actor?: string | null
  action: string
  resource?: string | null
  createdAt: string
}

export type AuditFilters = {
  actions: string[]
  actors: string[]
}

export type AuditListFilters = {
  action?: string
  actor?: string
  cursor?: string | null
  limit?: number
}

export type AuditListResult = {
  items: AuditEvent[]
  nextCursor: string | null
}

export async function listAuditFilters(): Promise<AuditFilters> {
  return apiRequest<AuditFilters>("/api/v1/admin/audit/filters")
}

export async function listAuditEvents(
  filters: AuditListFilters = {}
): Promise<AuditListResult> {
  const params = new URLSearchParams()
  if (filters.action?.trim()) params.set("action", filters.action.trim())
  if (filters.actor?.trim()) params.set("actor", filters.actor.trim())
  if (filters.cursor) params.set("cursor", filters.cursor)
  params.set("limit", String(filters.limit ?? 50))
  return apiRequest<AuditListResult>(`/api/v1/admin/audit?${params}`)
}
