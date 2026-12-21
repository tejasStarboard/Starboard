import { MagnifyingGlassIcon } from "@phosphor-icons/react"
import { LANE_MODE_OPTIONS } from "@workspace/quotes"
import { Input } from "@workspace/ui/components/input"
import { Label } from "@workspace/ui/components/label"

import { MoreFilters } from "@/components/browse/more-filters"
import { SearchMultiCombobox } from "@/components/browse/search-multi-combobox"
import { LocationCombobox } from "@/components/editor/location-combobox"

const MODE_OPTIONS = LANE_MODE_OPTIONS.map((item) => ({
  value: item.value,
  label: item.label,
}))

export function RateSearchFilters({
  query,
  origin,
  destination,
  carriers,
  equipment,
  modes,
  carrierOptions,
  equipmentOptions,
  advancedOpen,
  activeFilterCount,
  onQuery,
  onOrigin,
  onDestination,
  onCarriers,
  onEquipment,
  onModes,
  onAdvancedOpenChange,
  onClear,
}: {
  query: string
  origin: string
  destination: string
  carriers: string[]
  equipment: string[]
  modes: string[]
  carrierOptions: string[]
  equipmentOptions: string[]
  advancedOpen: boolean
  activeFilterCount: number
  onQuery: (value: string) => void
  onOrigin: (value: string) => void
  onDestination: (value: string) => void
  onCarriers: (value: string[]) => void
  onEquipment: (value: string[]) => void
  onModes: (value: string[]) => void
  onAdvancedOpenChange: (open: boolean) => void
  onClear: () => void
}) {
  return (
    <div className="flex flex-col gap-3">
      <div className="grid gap-3 md:grid-cols-3">
        <div className="relative">
          <MagnifyingGlassIcon className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            className="pl-8"
            value={query}
            onChange={(event) => onQuery(event.target.value)}
            placeholder="Search rates"
            aria-label="Search rates"
          />
        </div>
        <SearchMultiCombobox
          value={modes}
          options={MODE_OPTIONS}
          onValueChange={onModes}
          placeholder="All modes"
          emptyLabel="No matching mode."
          aria-label="Filter by mode"
        />
        <SearchMultiCombobox
          value={equipment}
          options={equipmentOptions.map((item) => ({
            value: item,
            label: item,
          }))}
          onValueChange={onEquipment}
          placeholder={
            equipmentOptions.length > 0
              ? "All equipment"
              : "No equipment listed"
          }
          emptyLabel={
            equipmentOptions.length > 0
              ? "No matching equipment."
              : "No equipment for this mode."
          }
          aria-label="Filter by equipment"
        />
      </div>
      <MoreFilters
        open={advancedOpen}
        onOpenChange={onAdvancedOpenChange}
        activeCount={activeFilterCount}
        onClear={onClear}
      >
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="flex flex-col gap-1.5">
            <Label>Origin</Label>
            <LocationCombobox
              value={origin}
              onValueChange={onOrigin}
              placeholder="Origin"
              aria-label="Filter by origin"
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label>Destination</Label>
            <LocationCombobox
              value={destination}
              onValueChange={onDestination}
              placeholder="Destination"
              aria-label="Filter by destination"
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label>Carrier</Label>
            <SearchMultiCombobox
              value={carriers}
              options={carrierOptions.map((item) => ({
                value: item,
                label: item,
              }))}
              onValueChange={onCarriers}
              placeholder={
                carrierOptions.length > 0
                  ? "All carriers"
                  : "No carriers listed"
              }
              emptyLabel={
                carrierOptions.length > 0
                  ? "No matching carrier."
                  : "No carriers for this mode."
              }
              aria-label="Filter by carrier"
            />
          </div>
        </div>
      </MoreFilters>
    </div>
  )
}
