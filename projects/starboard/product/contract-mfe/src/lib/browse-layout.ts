export const CONTRACTS_LAYOUT_KEY = "contract-mfe:contracts-layout"

export type BrowseLayout = "list" | "grid"

export function readBrowseLayout(): BrowseLayout {
  if (typeof window === "undefined") return "list"
  return window.localStorage.getItem(CONTRACTS_LAYOUT_KEY) === "grid"
    ? "grid"
    : "list"
}

export function writeBrowseLayout(layout: BrowseLayout) {
  window.localStorage.setItem(CONTRACTS_LAYOUT_KEY, layout)
}
