import { MagnifyingGlassIcon } from "@phosphor-icons/react"
import { CATALOG_STATUSES } from "@workspace/contract"
import { LANE_MODE_OPTIONS } from "@workspace/quotes"
import { Input } from "@workspace/ui/components/input"
import { Label } from "@workspace/ui/components/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select"

import { BrowseLayoutToggle } from "@/components/browse/browse-layout-toggle"
import { MoreFilters } from "@/components/browse/more-filters"
import { SearchCombobox } from "@/components/browse/search-combobox"
import { useCrmCarrierOptions } from "@/hooks/use-crm-company-options"
import { titleCase } from "@/lib/browse-format"
import type { BrowseLayout } from "@/lib/browse-layout"

export function ContractFilters({
  query,
  carrier,
  mode,
  status,
  layout,
  advancedOpen,
  activeFilterCount,
  onQuery,
  onCarrier,
  onMode,
  onStatus,
  onLayout,
  onAdvancedOpenChange,
  onClear,
}: {
  query: string
  carrier: string
  mode: string
  status: string
  layout: BrowseLayout
  advancedOpen: boolean
  activeFilterCount: number
  onQuery: (value: string) => void
  onCarrier: (value: string) => void
  onMode: (value: string) => void
  onStatus: (value: string) => void
  onLayout: (layout: BrowseLayout) => void
  onAdvancedOpenChange: (open: boolean) => void
  onClear: () => void
}) {
  const carriersQuery = useCrmCarrierOptions(mode === "all" ? null : mode)
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative w-full sm:w-56">
          <MagnifyingGlassIcon className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            className="pl-8"
            value={query}
            onChange={(event) => onQuery(event.target.value)}
            placeholder="Search contracts"
            aria-label="Search contracts"
          />
        </div>
        <BrowseLayoutToggle layout={layout} onChange={onLayout} />
      </div>
      <MoreFilters
        open={advancedOpen}
        onOpenChange={onAdvancedOpenChange}
        activeCount={activeFilterCount}
        onClear={onClear}
      >
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="flex flex-col gap-1.5">
            <Label>Carrier</Label>
            <SearchCombobox
              value={carrier}
              options={carriersQuery.options}
              onValueChange={onCarrier}
              placeholder="Carrier"
              emptyLabel="No matching carrier."
              allowCustom
              aria-label="Filter by carrier"
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label>Mode</Label>
            <Select
              value={mode}
              onValueChange={(value) => {
                if (value == null) return
                onMode(String(value))
              }}
            >
              <SelectTrigger size="sm">
                <SelectValue>
                  {mode === "all"
                    ? "All modes"
                    : (LANE_MODE_OPTIONS.find((item) => item.value === mode)
                        ?.label ?? mode)}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All modes</SelectItem>
                {LANE_MODE_OPTIONS.map((item) => (
                  <SelectItem key={item.value} value={item.value}>
                    {item.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex flex-col gap-1.5">
            <Label>Status</Label>
            <Select
              value={status}
              onValueChange={(value) => {
                if (value == null) return
                onStatus(String(value))
              }}
            >
              <SelectTrigger size="sm">
                <SelectValue>
                  {status === "all" ? "All statuses" : titleCase(status)}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All statuses</SelectItem>
                {CATALOG_STATUSES.map((item) => (
                  <SelectItem key={item} value={item}>
                    {titleCase(item)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      </MoreFilters>
    </div>
  )
}
