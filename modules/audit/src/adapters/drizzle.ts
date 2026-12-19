import type { Db } from "@workspace/db"
import { auditEvents, user, type AuditEventRow } from "@workspace/db/schema"
import { and, asc, desc, eq, gte, isNotNull, lte, or, sql } from "drizzle-orm"

import type {
  AuditEvent,
  AuditEventInput,
  AuditFacets,
  AuditListInput,
  AuditListResult,
  AuditPort,
} from "../port"

function mapAuditEvent(row: AuditEventRow): AuditEvent {
  return {
    id: row.id,
    actor: row.actor,
    action: row.action,
    resource: row.resource,
    metadata: row.metadata ?? undefined,
    createdAt: row.createdAt,
  }
}

function actorEmail(value: string): string {
  const trimmed = value.trim()
  return trimmed.startsWith("sa:") ? trimmed.slice(3) : trimmed
}

export class DrizzleAuditAdapter implements AuditPort {
  constructor(private readonly db: Db) {}

  async record(event: AuditEventInput): Promise<void> {
    await this.db.insert(auditEvents).values({
      actor: event.actor ?? null,
      action: event.action,
      resource: event.resource ?? null,
      metadata: event.metadata ?? null,
    })
  }

  async list(input: AuditListInput = {}): Promise<AuditListResult> {
    const limit = Math.min(Math.max(input.limit ?? 50, 1), 200)
    const filters = []
    if (input.action) filters.push(eq(auditEvents.action, input.action))
    if (input.actor?.trim()) {
      const raw = input.actor.trim()
      const email = actorEmail(raw)
      filters.push(
        or(
          eq(auditEvents.actor, raw),
          eq(auditEvents.actor, email),
          eq(auditEvents.actor, `sa:${email}`),
          sql`coalesce(${auditEvents.metadata}->>'targetEmail','') = ${email}`,
          sql`coalesce(${auditEvents.metadata}->>'previousEmail','') = ${email}`,
          sql`coalesce(${auditEvents.metadata}->>'targetUserId','') in (select ${user.id} from ${user} where ${user.email} = ${email})`,
          sql`coalesce(${auditEvents.metadata}->>'previousUserId','') in (select ${user.id} from ${user} where ${user.email} = ${email})`
        )!
      )
    }
    if (input.from) filters.push(gte(auditEvents.createdAt, input.from))
    if (input.to) filters.push(lte(auditEvents.createdAt, input.to))
    if (input.cursor) {
      const [ts, id] = input.cursor.split("|")
      if (ts && id) {
        filters.push(
          sql`(${auditEvents.createdAt}, ${auditEvents.id}) < (${new Date(ts)}::timestamptz, ${id}::uuid)`
        )
      }
    }

    const rows = await this.db
      .select()
      .from(auditEvents)
      .where(filters.length ? and(...filters) : undefined)
      .orderBy(desc(auditEvents.createdAt), desc(auditEvents.id))
      .limit(limit + 1)

    const page = rows.slice(0, limit)
    const last = page[page.length - 1]
    const nextCursor =
      rows.length > limit && last
        ? `${last.createdAt.toISOString()}|${last.id}`
        : null

    return {
      items: page.map(mapAuditEvent),
      nextCursor,
    }
  }

  async facets(): Promise<AuditFacets> {
    const [actionRows, actorRows, userRows] = await Promise.all([
      this.db
        .selectDistinct({ action: auditEvents.action })
        .from(auditEvents)
        .orderBy(asc(auditEvents.action)),
      this.db
        .selectDistinct({ actor: auditEvents.actor })
        .from(auditEvents)
        .where(isNotNull(auditEvents.actor))
        .orderBy(asc(auditEvents.actor)),
      this.db
        .selectDistinct({ email: user.email })
        .from(user)
        .orderBy(asc(user.email)),
    ])

    const actors = [
      ...new Set([
        ...actorRows
          .map((r) => r.actor)
          .filter((actor): actor is string => Boolean(actor?.trim())),
        ...userRows
          .map((r) => r.email)
          .filter((email): email is string => Boolean(email?.trim())),
      ]),
    ].sort((a, b) => a.localeCompare(b))

    return {
      actions: actionRows.map((r) => r.action).filter(Boolean),
      actors,
    }
  }
}
