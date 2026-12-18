import type {
  AuditEvent,
  AuditEventInput,
  AuditFacets,
  AuditListInput,
  AuditListResult,
  AuditPort,
} from "../port"

export class MemoryAuditAdapter implements AuditPort {
  readonly #events: AuditEvent[] = []
  #seq = 0

  get events(): readonly AuditEvent[] {
    return this.#events
  }

  async record(event: AuditEventInput): Promise<void> {
    const row: AuditEvent = {
      ...event,
      id: `aud_mem_${++this.#seq}`,
      createdAt: new Date(),
    }
    this.#events.unshift(row)
    console.info("[audit]", event)
  }

  async list(input: AuditListInput = {}): Promise<AuditListResult> {
    const limit = Math.min(Math.max(input.limit ?? 50, 1), 200)
    let items = [...this.#events]
    if (input.action) items = items.filter((e) => e.action === input.action)
    if (input.actor?.trim()) {
      const raw = input.actor.trim()
      const email = raw.startsWith("sa:") ? raw.slice(3) : raw
      items = items.filter((e) => {
        const actor = e.actor ?? ""
        const meta = e.metadata ?? {}
        return (
          actor === raw ||
          actor === email ||
          actor === `sa:${email}` ||
          meta.targetEmail === email ||
          meta.previousEmail === email ||
          meta.targetUserId === email ||
          meta.previousUserId === email
        )
      })
    }
    if (input.from) {
      items = items.filter((e) => e.createdAt >= input.from!)
    }
    if (input.to) {
      items = items.filter((e) => e.createdAt <= input.to!)
    }
    if (input.cursor) {
      const [ts, id] = input.cursor.split("|")
      if (ts && id) {
        const cursorDate = new Date(ts).getTime()
        items = items.filter((e) => {
          const t = e.createdAt.getTime()
          return t < cursorDate || (t === cursorDate && e.id < id)
        })
      }
    }
    const page = items.slice(0, limit)
    const last = page[page.length - 1]
    const nextCursor =
      items.length > limit && last
        ? `${last.createdAt.toISOString()}|${last.id}`
        : null
    return { items: page, nextCursor }
  }

  async facets(): Promise<AuditFacets> {
    const actions = [
      ...new Set(this.#events.map((e) => e.action).filter(Boolean)),
    ].sort()
    const actors = [
      ...new Set(
        this.#events
          .map((e) => e.actor)
          .filter((actor): actor is string => Boolean(actor?.trim()))
      ),
    ].sort()
    return { actions, actors }
  }
}
