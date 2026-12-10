import type { Db } from "@workspace/db"
import { auditEvents } from "@workspace/db/schema"

import type { AuditEventInput, AuditPort } from "../port"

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
}
