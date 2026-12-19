import type { Db } from "@workspace/db"
import type { JsonObject } from "@workspace/module-kit"

export type EntityHistoryDb = {
  insert: Db["insert"]
  select: Db["select"]
}

export type EntityHistoryRecord = {
  id: string
  orgId: string
  entityType: string
  entityId: string
  action: string
  actor: string | null
  payload: Record<string, unknown> | null
  diff: Record<string, unknown> | null
  snapshot: Record<string, unknown> | null
  createdAt: Date
}

export type RecordEntityHistoryInput = {
  orgId: string
  entityType: string
  entityId: string
  action: string
  actor?: string | null
  payload?: JsonObject | null
  before: unknown | null
  after: unknown
}

export type AppendEntityHistoryInput = {
  orgId: string
  entityType: string
  entityId: string
  action: string
  actor?: string | null
  payload?: JsonObject | null
  diff?: JsonObject | null
  snapshot?: JsonObject | null
  createdAt?: Date
}

export type ListEntityHistoryInput = {
  orgId: string
  entityType: string
  entityId: string
}

export interface EntityHistoryPort {
  record(
    input: RecordEntityHistoryInput,
    db?: EntityHistoryDb
  ): Promise<EntityHistoryRecord>
  append(
    input: AppendEntityHistoryInput,
    db?: EntityHistoryDb
  ): Promise<EntityHistoryRecord>
  list(
    input: ListEntityHistoryInput,
    db?: EntityHistoryDb
  ): Promise<EntityHistoryRecord[]>
  get(
    input: ListEntityHistoryInput & { id: string },
    db?: EntityHistoryDb
  ): Promise<EntityHistoryRecord | null>
}
