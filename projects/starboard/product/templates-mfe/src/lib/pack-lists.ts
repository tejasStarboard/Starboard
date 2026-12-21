import type { DocumentPackKind } from "@workspace/documents"

import type { PackFilter } from "@/lib/templates-query-keys"
import { listSections, listTemplates } from "@/lib/templates-api"

function byUpdatedAtDesc<T extends { updatedAt: string }>(left: T, right: T) {
  return right.updatedAt.localeCompare(left.updatedAt)
}

async function loadBothPacks<T extends { updatedAt: string }>(
  load: (packKind: DocumentPackKind) => Promise<T[]>
) {
  const [quotes, bookings] = await Promise.all([load("quote"), load("booking")])
  return [...quotes, ...bookings].sort(byUpdatedAtDesc)
}

export async function loadTemplates(pack: PackFilter) {
  if (pack !== "all") return listTemplates(pack)
  return loadBothPacks(listTemplates)
}

export async function loadSections(pack: PackFilter) {
  if (pack !== "all") return listSections(pack)
  return loadBothPacks(listSections)
}

export function filterByNeedle<T>(
  items: T[],
  query: string,
  haystack: (item: T) => string
) {
  const needle = query.trim().toLowerCase()
  if (!needle) return items
  return items.filter((item) => haystack(item).toLowerCase().includes(needle))
}
