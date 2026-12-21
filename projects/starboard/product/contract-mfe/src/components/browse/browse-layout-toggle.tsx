import { RowsIcon, SquaresFourIcon } from "@phosphor-icons/react"
import { Button } from "@workspace/ui/components/button"
import {
  ButtonGroup,
  ButtonGroupSeparator,
} from "@workspace/ui/components/button-group"

import type { BrowseLayout } from "@/lib/browse-layout"

export function BrowseLayoutToggle({
  layout,
  onChange,
}: {
  layout: BrowseLayout
  onChange: (layout: BrowseLayout) => void
}) {
  return (
    <ButtonGroup aria-label="Contract layout" className="sm:ml-auto">
      <Button
        type="button"
        size="sm"
        variant={layout === "list" ? "default" : "outline"}
        aria-label="List view"
        aria-pressed={layout === "list"}
        className="h-8"
        onClick={() => onChange("list")}
      >
        <RowsIcon className="size-4" />
      </Button>
      <ButtonGroupSeparator />
      <Button
        type="button"
        size="sm"
        variant={layout === "grid" ? "default" : "outline"}
        aria-label="Grid view"
        aria-pressed={layout === "grid"}
        className="h-8"
        onClick={() => onChange("grid")}
      >
        <SquaresFourIcon className="size-4" />
      </Button>
    </ButtonGroup>
  )
}
