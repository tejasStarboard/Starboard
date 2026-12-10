export type RegisteredAuditEvent = {
  action: string
  resource?: string
  /** Package / file hint for failure messages. */
  source?: string
}

function eventKey(action: string, resource?: string): string {
  return `${action}::${resource ?? ""}`
}

const registry = new Map<string, RegisteredAuditEvent>()

export function registerAuditEvent(event: RegisteredAuditEvent): void {
  const key = eventKey(event.action, event.resource)
  const existing = registry.get(key)
  if (existing) {
    throw new Error(
      `Duplicate audit event action+resource "${event.action}" / "${event.resource ?? ""}"` +
        (existing.source || event.source
          ? ` (existing: ${existing.source ?? "unknown"}, new: ${event.source ?? "unknown"})`
          : "")
    )
  }
  registry.set(key, event)
}

export function listRegisteredAuditEvents(): RegisteredAuditEvent[] {
  return [...registry.values()]
}

export function clearRegisteredAuditEvents(): void {
  registry.clear()
}

/** Assert every registered event has a unique action+resource pair. */
export function assertUniqueAuditEvents(
  events: RegisteredAuditEvent[] = listRegisteredAuditEvents()
): void {
  const seen = new Map<string, RegisteredAuditEvent>()
  const duplicates: string[] = []

  for (const event of events) {
    const key = eventKey(event.action, event.resource)
    const prior = seen.get(key)
    if (prior) {
      duplicates.push(
        `"${event.action}" / "${event.resource ?? ""}"` +
          ` (${prior.source ?? "unknown"} vs ${event.source ?? "unknown"})`
      )
      continue
    }
    seen.set(key, event)
  }

  if (duplicates.length > 0) {
    throw new Error(
      `Duplicate audit events by action+resource:\n- ${duplicates.join("\n- ")}`
    )
  }
}
