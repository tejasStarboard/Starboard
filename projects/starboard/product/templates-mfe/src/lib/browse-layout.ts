export const BROWSE_LAYOUT_KEY = "templates-mfe:browse-layout"

export type BrowseLayout = "list" | "grid"

export function readBrowseLayout(): BrowseLayout {
  if (typeof window === "undefined") return "list"
  return window.localStorage.getItem(BROWSE_LAYOUT_KEY) === "grid"
    ? "grid"
    : "list"
}

export function writeBrowseLayout(layout: BrowseLayout) {
  window.localStorage.setItem(BROWSE_LAYOUT_KEY, layout)
}
