import {
  asPackDetails,
  isCatalogStatus,
  type CatalogItemRecord,
} from "@workspace/catalog-kernel"
import type { CatalogItemRow } from "@workspace/db/schema/catalog"
import type { JsonObject } from "@workspace/module-kit"

export function asJson(value: unknown): JsonObject {
  return JSON.parse(JSON.stringify(value ?? {})) as JsonObject
}

export function mapCatalogItem(row: CatalogItemRow): CatalogItemRecord {
  return {
    id: row.id,
    orgId: row.orgId,
    packId: row.packId,
    kind: row.kind,
    name: row.name,
    status: isCatalogStatus(row.status) ? row.status : "draft",
    isActive: row.isActive,
    validFrom: row.validFrom ? row.validFrom.toISOString() : null,
    validTo: row.validTo ? row.validTo.toISOString() : null,
    details: asPackDetails(row.details),
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  }
}

export function parseDate(value: string | null | undefined): Date | null {
  if (!value?.trim()) return null
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? null : date
}
