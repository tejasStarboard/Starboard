export const SIDEBAR_SECTIONS_KEY = "crm-mfe:sidebar-sections"

export type SidebarSectionId = "properties" | "related" | "members" | "outreach"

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

export function statusLabel(value: string) {
  return value.replaceAll("_", " ")
}
