import type { JsonObject } from "@workspace/module-kit"

export type EntityReverseOp =
  | { path: string[]; value: unknown }
  | { path: string[]; remove: true }

export type EntityReverseDiff = {
  ops: EntityReverseOp[]
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value)
}

function deepEqual(left: unknown, right: unknown): boolean {
  if (Object.is(left, right)) return true
  if (Array.isArray(left) && Array.isArray(right)) {
    if (left.length !== right.length) return false
    return left.every((item, index) => deepEqual(item, right[index]))
  }
  if (isPlainObject(left) && isPlainObject(right)) {
    const keys = new Set([...Object.keys(left), ...Object.keys(right)])
    for (const key of keys) {
      if (!deepEqual(left[key], right[key])) return false
    }
    return true
  }
  return false
}

function collectReverseOps(
  before: unknown,
  after: unknown,
  path: string[]
): EntityReverseOp[] {
  if (deepEqual(before, after)) return []
  if (isPlainObject(before) && isPlainObject(after)) {
    const ops: EntityReverseOp[] = []
    const keys = new Set([...Object.keys(before), ...Object.keys(after)])
    for (const key of keys) {
      const nextPath = [...path, key]
      if (!(key in after)) {
        ops.push({ path: nextPath, value: before[key] })
        continue
      }
      if (!(key in before)) {
        ops.push({ path: nextPath, remove: true })
        continue
      }
      ops.push(...collectReverseOps(before[key], after[key], nextPath))
    }
    return ops
  }
  return [{ path, value: before }]
}

/** Reverse patch that turns `after` back into `before`. */
export function reverseEntityDiff(
  before: unknown,
  after: unknown
): EntityReverseDiff {
  return { ops: collectReverseOps(before, after, []) }
}

export function emptyEntityDiff(): EntityReverseDiff {
  return { ops: [] }
}

export function isEntityReverseDiff(
  value: unknown
): value is EntityReverseDiff {
  if (!isPlainObject(value) || !Array.isArray(value.ops)) return false
  return value.ops.every((op) => {
    if (!isPlainObject(op) || !Array.isArray(op.path)) return false
    if (!op.path.every((part) => typeof part === "string")) return false
    return "value" in op || op.remove === true
  })
}

function cloneJson<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T
}

export function toEntityJson(value: unknown): JsonObject {
  return JSON.parse(JSON.stringify(value)) as JsonObject
}

function setAtPath(root: unknown, path: string[], value: unknown): unknown {
  if (path.length === 0) return cloneJson(value)
  if (!isPlainObject(root) && !Array.isArray(root)) {
    throw new Error("cannot apply history diff")
  }
  let cursor: Record<string, unknown> | unknown[] = root as
    | Record<string, unknown>
    | unknown[]
  for (let index = 0; index < path.length - 1; index += 1) {
    const key = path[index]!
    const next = Array.isArray(cursor) ? cursor[Number(key)] : cursor[key]
    if (next == null || typeof next !== "object") {
      throw new Error("cannot apply history diff")
    }
    cursor = next as Record<string, unknown> | unknown[]
  }
  const last = path[path.length - 1]!
  if (Array.isArray(cursor)) {
    cursor[Number(last)] = cloneJson(value)
  } else {
    cursor[last] = cloneJson(value)
  }
  return root
}

function removeAtPath(root: unknown, path: string[]): unknown {
  if (path.length === 0) return root
  if (!isPlainObject(root) && !Array.isArray(root)) {
    throw new Error("cannot apply history diff")
  }
  let cursor: Record<string, unknown> | unknown[] = root as
    | Record<string, unknown>
    | unknown[]
  for (let index = 0; index < path.length - 1; index += 1) {
    const key = path[index]!
    const next = Array.isArray(cursor) ? cursor[Number(key)] : cursor[key]
    if (next == null || typeof next !== "object") {
      throw new Error("cannot apply history diff")
    }
    cursor = next as Record<string, unknown> | unknown[]
  }
  const last = path[path.length - 1]!
  if (Array.isArray(cursor)) {
    cursor.splice(Number(last), 1)
  } else {
    delete cursor[last]
  }
  return root
}

export function applyReverseEntityDiff(
  after: unknown,
  diff: EntityReverseDiff
): unknown {
  let current = cloneJson(after)
  for (const op of diff.ops) {
    if ("remove" in op && op.remove) {
      current = removeAtPath(current, op.path)
    } else if ("value" in op) {
      current = setAtPath(current, op.path, op.value)
    }
  }
  return current
}

export function reverseDiffToJson(diff: EntityReverseDiff): JsonObject {
  return JSON.parse(JSON.stringify(diff)) as JsonObject
}

export type EntityHistoryRebuildRow = {
  id: string
  diff: unknown
  snapshot: unknown
}

/**
 * Rebuild an entity as it was after `historyId`.
 * Starts from the current document and applies newer reverse diffs in order.
 */
export function rebuildEntityAt(
  current: unknown,
  rowsNewestFirst: EntityHistoryRebuildRow[],
  historyId: string
): unknown | null {
  const targetIndex = rowsNewestFirst.findIndex((row) => row.id === historyId)
  if (targetIndex < 0) return null
  if (targetIndex === 0) return cloneJson(current)

  let working = cloneJson(current)
  for (let index = 0; index < targetIndex; index += 1) {
    const row = rowsNewestFirst[index]!
    if (isEntityReverseDiff(row.diff)) {
      working = applyReverseEntityDiff(working, row.diff)
      continue
    }
    const older = rowsNewestFirst[index + 1]
    if (older?.snapshot != null) {
      working = cloneJson(older.snapshot)
      continue
    }
    const target = rowsNewestFirst[targetIndex]!
    return target.snapshot != null ? cloneJson(target.snapshot) : null
  }
  return working
}

export function entityHistoryCanRestore(
  current: unknown,
  rowsNewestFirst: EntityHistoryRebuildRow[],
  historyId: string
): boolean {
  return rebuildEntityAt(current, rowsNewestFirst, historyId) != null
}
