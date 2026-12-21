export const CATALOG_STATUSES = ["draft", "active", "expired"] as const

export type CatalogStatus = (typeof CATALOG_STATUSES)[number]

export const CATALOG_STATUS_LABELS: Record<CatalogStatus, string> = {
  draft: "Draft",
  active: "Active",
  expired: "Expired",
}

export function isCatalogStatus(value: string): value is CatalogStatus {
  return (CATALOG_STATUSES as readonly string[]).includes(value)
}

export function catalogStatusLabel(status: CatalogStatus): string {
  return CATALOG_STATUS_LABELS[status]
}

function startOfDay(value: Date): number {
  return Date.UTC(
    value.getUTCFullYear(),
    value.getUTCMonth(),
    value.getUTCDate()
  )
}

/** Active items whose validity window covers `now` can be searched and quoted. */
export function isCatalogItemSearchable(
  item: {
    status: string
    isActive?: boolean
    validFrom: string | Date | null
    validTo: string | Date | null
  },
  now: Date = new Date()
): boolean {
  if (item.isActive === false) return false
  if (item.status !== "active") return false
  const today = startOfDay(now)
  if (item.validFrom) {
    const from = startOfDay(new Date(item.validFrom))
    if (Number.isFinite(from) && from > today) return false
  }
  if (item.validTo) {
    const to = startOfDay(new Date(item.validTo))
    if (Number.isFinite(to) && to < today) return false
  }
  return true
}
