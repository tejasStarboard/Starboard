import { EyeIcon } from "@phosphor-icons/react"
import {
  QUOTE_STATUS_LABELS,
  QUOTE_STATUSES,
  type QuoteStatus,
} from "@workspace/quotes"
import { Button } from "@workspace/ui/components/button"
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@workspace/ui/components/dropdown-menu"

import {
  nextVisibleQuoteStatuses,
  visibleQuoteStatuses,
} from "@/lib/quote-display"

type QuoteStatusVisibilityProps = {
  selected: readonly string[]
  onSelectedChange: (status: QuoteStatus[]) => void
}

export function QuoteStatusVisibility({
  selected,
  onSelectedChange,
}: QuoteStatusVisibilityProps) {
  const visible = visibleQuoteStatuses(selected)
  const visibleSet = new Set(visible)
  const allVisible = visible.length === QUOTE_STATUSES.length

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="size-8"
            aria-label={
              allVisible
                ? "Visible statuses"
                : `Visible statuses: ${visible.length} selected`
            }
          />
        }
      >
        <EyeIcon className="size-4" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-52">
        <DropdownMenuGroup>
          <DropdownMenuLabel>Statuses</DropdownMenuLabel>
          <DropdownMenuSeparator />
          {QUOTE_STATUSES.map((status) => (
            <DropdownMenuCheckboxItem
              key={status}
              checked={visibleSet.has(status)}
              closeOnClick={false}
              onCheckedChange={(checked) => {
                onSelectedChange(
                  nextVisibleQuoteStatuses(selected, status, Boolean(checked))
                )
              }}
            >
              {QUOTE_STATUS_LABELS[status]}
            </DropdownMenuCheckboxItem>
          ))}
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
