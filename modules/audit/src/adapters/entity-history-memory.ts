import {
  emptyEntityDiff,
  reverseDiffToJson,
  reverseEntityDiff,
  toEntityJson,
} from "../entity-diff"
import type {
  AppendEntityHistoryInput,
  EntityHistoryPort,
  EntityHistoryRecord,
  ListEntityHistoryInput,
  RecordEntityHistoryInput,
} from "../entity-history"

export class MemoryEntityHistoryAdapter implements EntityHistoryPort {
  readonly #rows: EntityHistoryRecord[] = []
  #seq = 0

  async record(input: RecordEntityHistoryInput): Promise<EntityHistoryRecord> {
    const after = toEntityJson(input.after)
    const diff =
      input.before == null
        ? emptyEntityDiff()
        : reverseEntityDiff(toEntityJson(input.before), after)
    return this.append({
      orgId: input.orgId,
      entityType: input.entityType,
      entityId: input.entityId,
      action: input.action,
      actor: input.actor ?? null,
      payload: input.payload ?? null,
      diff: reverseDiffToJson(diff),
      snapshot: null,
    })
  }

  async append(input: AppendEntityHistoryInput): Promise<EntityHistoryRecord> {
    const row: EntityHistoryRecord = {
      id: `hist_mem_${++this.#seq}`,
      orgId: input.orgId,
      entityType: input.entityType,
      entityId: input.entityId,
      action: input.action,
      actor: input.actor ?? null,
      payload: (input.payload as Record<string, unknown> | null) ?? null,
      diff: (input.diff as Record<string, unknown> | null) ?? null,
      snapshot: (input.snapshot as Record<string, unknown> | null) ?? null,
      createdAt: input.createdAt ?? new Date(),
    }
    this.#rows.unshift(row)
    return row
  }

  async list(input: ListEntityHistoryInput): Promise<EntityHistoryRecord[]> {
    return this.#rows
      .filter(
        (row) =>
          row.orgId === input.orgId &&
          row.entityType === input.entityType &&
          row.entityId === input.entityId
      )
      .sort(
        (left, right) => right.createdAt.getTime() - left.createdAt.getTime()
      )
  }

  async get(
    input: ListEntityHistoryInput & { id: string }
  ): Promise<EntityHistoryRecord | null> {
    return (
      this.#rows.find(
        (row) =>
          row.id === input.id &&
          row.orgId === input.orgId &&
          row.entityType === input.entityType &&
          row.entityId === input.entityId
      ) ?? null
    )
  }
}
