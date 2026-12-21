export const CRM_LAYOUT_KEY = "crm-mfe:browse-layout"

export type BrowseLayout = "list" | "grid"

export function readBrowseLayout(): BrowseLayout {
  if (typeof window === "undefined") return "list"
  return window.localStorage.getItem(CRM_LAYOUT_KEY) === "grid"
    ? "grid"
    : "list"
}

export function writeBrowseLayout(layout: BrowseLayout) {
  window.localStorage.setItem(CRM_LAYOUT_KEY, layout)
}
