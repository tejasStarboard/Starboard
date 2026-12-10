import type { AuditEventInput, AuditPort } from "../port"

export class MemoryAuditAdapter implements AuditPort {
  readonly #events: AuditEventInput[] = []

  get events(): readonly AuditEventInput[] {
    return this.#events
  }

  async record(event: AuditEventInput): Promise<void> {
    this.#events.push(event)
    console.info("[audit]", event)
  }
}
