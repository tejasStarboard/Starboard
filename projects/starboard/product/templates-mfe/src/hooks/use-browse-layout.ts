import { useState } from "react"

import {
  readBrowseLayout,
  writeBrowseLayout,
  type BrowseLayout,
} from "@/lib/browse-layout"

export function useBrowseLayout() {
  const [layout, setLayout] = useState<BrowseLayout>(() => readBrowseLayout())

  function setBrowseLayout(next: BrowseLayout) {
    writeBrowseLayout(next)
    setLayout(next)
  }

  return { layout, setBrowseLayout }
}
