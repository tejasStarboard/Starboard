import { FunnelIcon } from "@phosphor-icons/react"
import { Button } from "@workspace/ui/components/button"
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@workspace/ui/components/dropdown-menu"
import { Input } from "@workspace/ui/components/input"
import { cn } from "@workspace/ui/lib/utils"

import {
  FREIGHT_MODE_LABELS,
  FREIGHT_MODES,
  isFreightMode,
  type FreightMode,
} from "@/carriers/modes"

type CarrierSearchBarProps = {
  query: string
  mode: FreightMode
  activeOnly: boolean
  className?: string
  onQueryChange: (query: string) => void
  onModeChange: (mode: FreightMode) => void
  onActiveOnlyChange: (activeOnly: boolean) => void
}

export function CarrierSearchBar({
  query,
  mode,
  activeOnly,
  className,
  onQueryChange,
  onModeChange,
  onActiveOnlyChange,
}: CarrierSearchBarProps) {
  const filterLabel = activeOnly
    ? `Active ${FREIGHT_MODE_LABELS[mode]} carriers`
    : `Filter ${FREIGHT_MODE_LABELS[mode]} carriers`

  return (
    <div className={cn("flex items-center gap-1.5", className)}>
      <Input
        type="search"
        value={query}
        placeholder="Search carriers"
        aria-label="Search carriers"
        onChange={(event) => onQueryChange(event.target.value)}
      />
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button
              type="button"
              size="icon"
              variant={activeOnly ? "default" : "outline"}
              aria-label={filterLabel}
              title={filterLabel}
            />
          }
        >
          <FunnelIcon />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="min-w-40">
          <DropdownMenuGroup>
            <DropdownMenuLabel>Modes</DropdownMenuLabel>
            <DropdownMenuRadioGroup
              value={mode}
              onValueChange={(value) => {
                if (isFreightMode(value)) {
                  onModeChange(value)
                }
              }}
            >
              {FREIGHT_MODES.map((item) => (
                <DropdownMenuRadioItem key={item} value={item}>
                  {FREIGHT_MODE_LABELS[item]}
                </DropdownMenuRadioItem>
              ))}
            </DropdownMenuRadioGroup>
          </DropdownMenuGroup>
          <DropdownMenuSeparator />
          <DropdownMenuGroup>
            <DropdownMenuCheckboxItem
              checked={activeOnly}
              closeOnClick={false}
              onCheckedChange={(checked) => {
                onActiveOnlyChange(checked === true)
              }}
            >
              Active only
            </DropdownMenuCheckboxItem>
          </DropdownMenuGroup>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  )
}
