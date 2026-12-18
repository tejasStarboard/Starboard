import { InjectionToken, type JsonObject } from "@workspace/module-kit"

export type AuditEventInput = {
  actor?: string | null
  action: string
  resource?: string | null
  metadata?: JsonObject
}

export type AuditEvent = AuditEventInput & {
  id: string
  createdAt: Date
}

export type AuditListInput = {
  limit?: number
  /** Opaque cursor = last createdAt ISO + id */
  cursor?: string
  action?: string
  actor?: string
  from?: Date
  to?: Date
}

export type AuditListResult = {
  items: AuditEvent[]
  nextCursor: string | null
}

export type AuditFacets = {
  actions: string[]
  actors: string[]
}

export interface AuditPort {
  record(event: AuditEventInput): Promise<void>
  list?(input?: AuditListInput): Promise<AuditListResult>
  /** Distinct action / actor values for console filters. */
  facets?(): Promise<AuditFacets>
}

export const AuditToken = new InjectionToken<AuditPort>("AuditPort")
