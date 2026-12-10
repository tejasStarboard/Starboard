import { InjectionToken, type JsonObject } from "@workspace/module-kit"

export type AuditEventInput = {
  actor?: string | null
  action: string
  resource?: string | null
  metadata?: JsonObject
}

export interface AuditPort {
  record(event: AuditEventInput): Promise<void>
}

export const AuditToken = new InjectionToken<AuditPort>("AuditPort")
