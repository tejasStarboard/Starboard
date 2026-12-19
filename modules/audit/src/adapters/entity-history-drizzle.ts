import type { Db } from "@workspace/db"
import { entityHistory, type EntityHistoryRow } from "@workspace/db/schema"
import { and, desc, eq } from "drizzle-orm"

import {
  emptyEntityDiff,
  reverseDiffToJson,
  reverseEntityDiff,
  toEntityJson,
} from "../entity-diff"
import type {
  AppendEntityHistoryInput,
  EntityHistoryDb,
  EntityHistoryPort,
  EntityHistoryRecord,
  ListEntityHistoryInput,
  RecordEntityHistoryInput,
} from "../entity-history"

function mapRow(row: EntityHistoryRow): EntityHistoryRecord {
  return {
    id: row.id,
    orgId: row.orgId,
    entityType: row.entityType,
    entityId: row.entityId,
    action: row.action,
    actor: row.actor,
    payload: (row.payload as Record<string, unknown> | null) ?? null,
    diff: (row.diff as Record<string, unknown> | null) ?? null,
    snapshot: (row.snapshot as Record<string, unknown> | null) ?? null,
    createdAt: row.createdAt,
  }
}

export class DrizzleEntityHistoryAdapter implements EntityHistoryPort {
  constructor(private readonly db: Db) {}

  private conn(db?: EntityHistoryDb): EntityHistoryDb {
    return db ?? this.db
  }

  async record(
    input: RecordEntityHistoryInput,
    db?: EntityHistoryDb
  ): Promise<EntityHistoryRecord> {
    const after = toEntityJson(input.after)
    const diff =
      input.before == null
        ? emptyEntityDiff()
        : reverseEntityDiff(toEntityJson(input.before), after)
    return this.append(
      {
        orgId: input.orgId,
        entityType: input.entityType,
        entityId: input.entityId,
        action: input.action,
        actor: input.actor ?? null,
        payload: input.payload ?? null,
        diff: reverseDiffToJson(diff),
        snapshot: null,
      },
      db
    )
  }

  async append(
    input: AppendEntityHistoryInput,
    db?: EntityHistoryDb
  ): Promise<EntityHistoryRecord> {
    const [row] = await this.conn(db)
      .insert(entityHistory)
      .values({
        orgId: input.orgId,
        entityType: input.entityType,
        entityId: input.entityId,
        action: input.action,
        actor: input.actor ?? null,
        payload: input.payload ?? null,
        diff: input.diff ?? null,
        snapshot: input.snapshot ?? null,
        ...(input.createdAt ? { createdAt: input.createdAt } : {}),
      })
      .returning()
    if (!row) throw new Error("failed to record entity history")
    return mapRow(row)
  }

  async list(
    input: ListEntityHistoryInput,
    db?: EntityHistoryDb
  ): Promise<EntityHistoryRecord[]> {
    const rows = await this.conn(db)
      .select()
      .from(entityHistory)
      .where(
        and(
          eq(entityHistory.orgId, input.orgId),
          eq(entityHistory.entityType, input.entityType),
          eq(entityHistory.entityId, input.entityId)
        )
      )
      .orderBy(desc(entityHistory.createdAt))
    return rows.map(mapRow)
  }

  async get(
    input: ListEntityHistoryInput & { id: string },
    db?: EntityHistoryDb
  ): Promise<EntityHistoryRecord | null> {
    const [row] = await this.conn(db)
      .select()
      .from(entityHistory)
      .where(
        and(
          eq(entityHistory.id, input.id),
          eq(entityHistory.orgId, input.orgId),
          eq(entityHistory.entityType, input.entityType),
          eq(entityHistory.entityId, input.entityId)
        )
      )
      .limit(1)
    return row ? mapRow(row) : null
  }
}
