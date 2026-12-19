import type { PackCatalog, PackFieldCatalog } from "@workspace/quotes-kernel"

import type { BindableRecord, DocumentBlock } from "./types"

const HIDDEN_FIELD_KEYS = new Set(["buyAmount", "buy", "marginValue"])

export function fieldPath(field: PackFieldCatalog): string {
  const path = field.details.path
  return typeof path === "string" && path.trim() ? path : field.key
}

export function isCustomerField(field: PackFieldCatalog): boolean {
  if (field.hidden) return false
  if (HIDDEN_FIELD_KEYS.has(field.key)) return false
  const path = fieldPath(field)
  return !path.toLowerCase().includes("buy")
}

export function readPath(source: unknown, path: string): unknown {
  if (!path) return undefined
  const parts = path.split(".").filter(Boolean)
  let current: unknown = source
  for (const part of parts) {
    if (current == null || typeof current !== "object") return undefined
    current = (current as Record<string, unknown>)[part]
  }
  return current
}

export function formatBindValue(value: unknown): string {
  if (value == null || value === "") return "—"
  if (typeof value === "boolean") return value ? "Yes" : "No"
  if (typeof value === "number") return String(value)
  if (typeof value === "string") return value
  if (Array.isArray(value)) {
    return value.map((item) => formatBindValue(item)).join(", ")
  }
  return JSON.stringify(value)
}

export function resolveFieldValue(
  row: Record<string, unknown>,
  field: PackFieldCatalog
): string {
  const path = fieldPath(field)
  const direct = readPath(row, path)
  if (direct !== undefined) return formatBindValue(direct)
  const nested = readPath(row.details, path.replace(/^details\./, ""))
  if (nested !== undefined) return formatBindValue(nested)
  return formatBindValue(row[field.key])
}

export function selectedFields(
  pack: PackCatalog,
  block: DocumentBlock
): PackFieldCatalog[] {
  const object = pack.objects.find((item) => item.key === block.objectKey)
  if (!object) return []
  const visible = object.fields.filter(isCustomerField)
  if (!block.fieldKeys || block.fieldKeys.length === 0) return visible
  const wanted = new Set(block.fieldKeys)
  return visible.filter((field) => wanted.has(field.key))
}

export function collectionRows(
  record: BindableRecord,
  objectKey: string | undefined
): Array<Record<string, unknown>> {
  if (!objectKey) return []
  return record.collections[objectKey] ?? []
}

export function objectRow(
  record: BindableRecord,
  objectKey: string | undefined
): Record<string, unknown> {
  if (!objectKey) return record.fields
  const rows = record.collections[objectKey]
  if (rows && rows[0]) return { ...record.fields, ...rows[0] }
  return record.fields
}
