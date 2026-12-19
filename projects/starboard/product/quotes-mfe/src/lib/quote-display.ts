import {
  COMPANY_TYPES,
  QUOTE_LIST_MODES,
  QUOTE_STATUS_LABELS,
  QUOTE_STATUSES,
  type QuoteStatus,
} from "@workspace/quotes"

import type { QuoteListItem } from "@/lib/quotes-api"

export const BROWSE_LAYOUT_KEY = "quotes-mfe:browse-layout"
export const SIDEBAR_SECTIONS_KEY = "quotes-mfe:sidebar-sections"

export type BrowseLayout = "list" | "board"
export type SidebarSectionId = "properties" | "labels" | "totals" | "activity"

export function readBrowseLayout(): BrowseLayout {
  if (typeof window === "undefined") return "list"
  const raw = window.localStorage.getItem(BROWSE_LAYOUT_KEY)
  return raw === "board" ? "board" : "list"
}

export function writeBrowseLayout(layout: BrowseLayout) {
  window.localStorage.setItem(BROWSE_LAYOUT_KEY, layout)
}

function readSidebarSections(): Partial<Record<SidebarSectionId, boolean>> {
  if (typeof window === "undefined") return {}
  try {
    const raw = window.localStorage.getItem(SIDEBAR_SECTIONS_KEY)
    if (!raw) return {}
    const parsed = JSON.parse(raw) as unknown
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return {}
    }
    return parsed as Partial<Record<SidebarSectionId, boolean>>
  } catch {
    return {}
  }
}

export function readSidebarSectionOpen(
  id: SidebarSectionId,
  fallback = true
): boolean {
  const value = readSidebarSections()[id]
  return typeof value === "boolean" ? value : fallback
}

export function writeSidebarSectionOpen(id: SidebarSectionId, open: boolean) {
  if (typeof window === "undefined") return
  const next = { ...readSidebarSections(), [id]: open }
  window.localStorage.setItem(SIDEBAR_SECTIONS_KEY, JSON.stringify(next))
}

export function companyTypeLabel(value: string | null | undefined): string {
  if (!value) return ""
  return COMPANY_TYPES.find((type) => type.value === value)?.label ?? value
}

export function modeLabel(value: string | null | undefined): string {
  if (!value) return ""
  return QUOTE_LIST_MODES.find((mode) => mode.value === value)?.label ?? value
}

export function formatShortDate(value: string | null | undefined): string {
  if (!value) return ""
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ""
  return date.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
  })
}

export function locationLabel(
  name: string | null | undefined,
  code: string | null | undefined
): string {
  return name?.trim() || code?.trim() || ""
}

export function quoteIssueTitle(item: QuoteListItem): string {
  const subject = item.subject?.trim()
  if (subject) return subject

  const customer = item.customerNameSnapshot?.trim() || "Untitled customer"
  const origin = locationLabel(item.originName, item.originCode)
  const destination = locationLabel(item.destinationName, item.destinationCode)
  if (origin && destination) return `${customer} · ${origin} → ${destination}`
  if (origin || destination) return `${customer} · ${origin || destination}`
  return customer
}

export function ownerInitials(name: string | null | undefined): string {
  const trimmed = name?.trim()
  if (!trimmed) return "?"
  const parts = trimmed.split(/\s+/).filter(Boolean)
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase()
  return `${parts[0]![0] ?? ""}${parts[1]![0] ?? ""}`.toUpperCase()
}

export function isKnownStatus(status: string): status is QuoteStatus {
  return (QUOTE_STATUSES as readonly string[]).includes(status)
}

/** Empty selection means every status is visible. */
export function visibleQuoteStatuses(
  selected: readonly string[]
): QuoteStatus[] {
  if (selected.length === 0) return [...QUOTE_STATUSES]
  return QUOTE_STATUSES.filter((status) => selected.includes(status))
}

export function nextVisibleQuoteStatuses(
  selected: readonly string[],
  status: QuoteStatus,
  checked: boolean
): QuoteStatus[] {
  const current = visibleQuoteStatuses(selected)
  const next = checked
    ? QUOTE_STATUSES.filter((item) => item === status || current.includes(item))
    : current.filter((item) => item !== status)
  if (next.length === 0) return current
  return next.length === QUOTE_STATUSES.length ? [] : next
}

export function statusLabel(status: string): string {
  if (isKnownStatus(status)) return QUOTE_STATUS_LABELS[status]
  return status
}
