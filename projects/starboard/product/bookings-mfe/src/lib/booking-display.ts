import {
  BOOKING_STATUSES,
  BOOKING_STATUS_LABELS,
  CATALOG_CARRIERS,
  isBookingStatus,
  type BookingDetailRow,
  type BookingRow,
  type BookingStatus,
} from "@workspace/bookings"
import { LANE_MODE_OPTIONS, isFreightLaneMode } from "@workspace/quotes"

export const BROWSE_LAYOUT_KEY = "bookings-mfe:browse-layout"
export const SIDEBAR_SECTIONS_KEY = "bookings-mfe:sidebar-sections"

export type SidebarSectionId =
  | "properties"
  | "identifiers"
  | "load"
  | "activity"

export type BrowseLayout = "list" | "board"

export type BookingListFilters = {
  q: string
  customer: string
  mode: string[]
  status: BookingStatus[]
}

export function emptyBookingListFilters(): BookingListFilters {
  return { q: "", customer: "", mode: [], status: [] }
}

export function readBrowseLayout(): BrowseLayout {
  if (typeof window === "undefined") return "list"
  return window.localStorage.getItem(BROWSE_LAYOUT_KEY) === "board"
    ? "board"
    : "list"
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

export function carrierLabel(
  carrierSlug: string,
  extras?: Record<string, string>
): string {
  const catalog = CATALOG_CARRIERS.find(
    (carrier) => carrier.slug === carrierSlug
  )
  if (catalog) return catalog.name
  const unlisted = extras?.carrierName?.trim()
  if (unlisted) return unlisted
  return carrierSlug || "Unlisted carrier"
}

export function routePlace(
  name: string | null | undefined,
  code: string | null | undefined
): string {
  return name?.trim() || code?.trim() || "—"
}

export function routePlaceDetail(
  name: string | null | undefined,
  code: string | null | undefined,
  country?: string | null
): string {
  const trimmedName = name?.trim() || ""
  const trimmedCode = code?.trim() || ""
  const trimmedCountry = country?.trim() || ""
  const place =
    trimmedName && trimmedCode && trimmedName !== trimmedCode
      ? `${trimmedName} (${trimmedCode})`
      : trimmedName || trimmedCode
  if (!place) return "—"
  return trimmedCountry ? `${place} · ${trimmedCountry}` : place
}

export function cargoConfigSummary(booking: BookingDetailRow): string[] {
  const lines: string[] = []
  for (const container of booking.cargoConfig.containers) {
    const qty = container.qty != null ? ` · qty ${container.qty}` : ""
    const weight = container.weightKg?.trim()
      ? ` · ${container.weightKg} kg`
      : ""
    lines.push(`${container.containerType}${qty}${weight}`)
  }
  for (const cargo of booking.cargoConfig.cargos) {
    const parts = [
      cargo.cargoType?.trim() || "Cargo",
      cargo.pieces != null ? `${cargo.pieces} pcs` : null,
      cargo.weightKg?.trim() ? `${cargo.weightKg} kg` : null,
      cargo.volumeCbm?.trim() ? `${cargo.volumeCbm} cbm` : null,
      cargo.chargeableWeightKg?.trim()
        ? `${cargo.chargeableWeightKg} kg chargeable`
        : null,
      cargo.isHazmat ? "Hazmat" : null,
    ].filter(Boolean)
    lines.push(parts.join(" · "))
  }
  if (booking.cargoConfig.freeDays != null) {
    lines.push(`Free days ${booking.cargoConfig.freeDays}`)
  }
  if (booking.cargoConfig.vehicleType?.trim()) {
    lines.push(booking.cargoConfig.vehicleType.trim())
  }
  return lines
}

export function partySummary(party: {
  name: string
  email: string
  address: string
}): string {
  return [party.name, party.email, party.address]
    .map((item) => item.trim())
    .filter(Boolean)
    .join(" · ")
}

export function formatDetailDate(value: string | null | undefined): string {
  if (!value) return "—"
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return "—"
  return date.toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  })
}

export function formatValidity(
  validFrom: string | null | undefined,
  validTo: string | null | undefined
): string {
  const from = formatDetailDate(validFrom)
  const to = formatDetailDate(validTo)
  if (from === "—" && to === "—") return "—"
  if (from === "—") return to
  if (to === "—") return from
  return `${from} – ${to}`
}

export function bookingRouteTitle(booking: BookingDetailRow): string {
  return `${routePlace(booking.originName, booking.originCode)} → ${routePlace(booking.destinationName, booking.destinationCode)}`
}

export function modeLabel(value: string | null | undefined): string {
  if (!value) return ""
  return (
    LANE_MODE_OPTIONS.find((mode) => mode.value === value)?.label ??
    value.toUpperCase()
  )
}

export function bookingTitle(item: BookingRow): string {
  const customer = item.customerNameSnapshot?.trim() || "No customer"
  const bookingNumber = item.externalBookingId.trim()
  if (bookingNumber) return `${customer} · ${bookingNumber}`
  if (item.quoteNumber) return `${customer} · ${item.quoteNumber}`
  return customer
}

export function bookingShortId(item: BookingRow): string {
  return item.quoteShortId || item.id.slice(0, 6).toUpperCase()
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

export function visibleBookingStatuses(
  selected: readonly string[]
): BookingStatus[] {
  if (selected.length === 0) return [...BOOKING_STATUSES]
  return BOOKING_STATUSES.filter((status) => selected.includes(status))
}

export function nextVisibleBookingStatuses(
  selected: readonly string[],
  status: BookingStatus,
  checked: boolean
): BookingStatus[] {
  const current = visibleBookingStatuses(selected)
  const next = checked
    ? BOOKING_STATUSES.filter(
        (item) => item === status || current.includes(item)
      )
    : current.filter((item) => item !== status)
  if (next.length === 0) return current
  return next.length === BOOKING_STATUSES.length ? [] : next
}

export function countActiveFilters(filters: BookingListFilters): number {
  return (
    (filters.q ? 1 : 0) +
    (filters.customer ? 1 : 0) +
    (filters.mode.length ? 1 : 0) +
    (filters.status.length ? 1 : 0)
  )
}

export function quoteModeFromDetails(
  details: Record<string, unknown>
): string | null {
  const lanes = details.lanes
  if (Array.isArray(lanes) && lanes[0] && typeof lanes[0] === "object") {
    const mode = (lanes[0] as { primaryServiceType?: unknown })
      .primaryServiceType
    if (typeof mode === "string" && isFreightLaneMode(mode)) return mode
  }
  if (typeof details.mode === "string" && isFreightLaneMode(details.mode)) {
    return details.mode
  }
  return null
}

export function statusLabel(status: string): string {
  return isBookingStatus(status) ? BOOKING_STATUS_LABELS[status] : status
}

export function ownerInitials(name: string | null | undefined): string {
  const trimmed = name?.trim()
  if (!trimmed) return "?"
  const parts = trimmed.split(/\s+/).filter(Boolean)
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase()
  return `${parts[0]![0] ?? ""}${parts[1]![0] ?? ""}`.toUpperCase()
}
