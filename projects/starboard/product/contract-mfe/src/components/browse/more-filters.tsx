import { CaretDownIcon } from "@phosphor-icons/react"
import { Button } from "@workspace/ui/components/button"
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@workspace/ui/components/collapsible"
import type { ReactNode } from "react"

export function MoreFilters({
  open,
  onOpenChange,
  activeCount,
  onClear,
  children,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  activeCount: number
  onClear: () => void
  children: ReactNode
}) {
  return (
    <Collapsible open={open} onOpenChange={onOpenChange}>
      <div className="flex flex-wrap items-center gap-3">
        <CollapsibleTrigger
          render={
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="gap-1.5 px-0 text-muted-foreground hover:bg-transparent hover:text-foreground aria-expanded:bg-transparent aria-expanded:text-muted-foreground dark:hover:bg-transparent dark:aria-expanded:bg-transparent"
            />
          }
        >
          More filters
          <CaretDownIcon
            className={`size-3.5 transition-transform ${open ? "rotate-180" : ""}`}
          />
        </CollapsibleTrigger>
        {activeCount > 0 ? (
          <Button
            type="button"
            size="sm"
            variant="ghost"
            className="text-muted-foreground"
            onClick={onClear}
          >
            Clear all
          </Button>
        ) : null}
      </div>
      <CollapsibleContent className="pt-3">{children}</CollapsibleContent>
    </Collapsible>
  )
}
