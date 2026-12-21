import { InvoiceIcon } from "@phosphor-icons/react"
import { RemoteTopBar } from "@workspace/ui/components/remote-top-bar"

import { RateSearchFilters } from "@/components/browse/rate-search-filters"
import { RateSearchLayout } from "@/components/browse/rate-search-layout"
import { RateSearchTable } from "@/components/browse/rate-search-table"
import { useRateSearch } from "@/hooks/use-rate-search"

export function RateSearch() {
  const search = useRateSearch()

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
      <RemoteTopBar icon={<InvoiceIcon />} rootLabel="Contracts" />
      <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-hidden p-4 md:p-6">
        <RateSearchFilters
          query={search.query}
          origin={search.origin}
          destination={search.destination}
          carriers={search.carriers}
          equipment={search.equipment}
          modes={search.modes}
          carrierOptions={search.carrierOptions}
          equipmentOptions={search.equipmentOptions}
          advancedOpen={search.advancedOpen}
          activeFilterCount={search.activeFilterCount}
          onQuery={search.setQuery}
          onOrigin={search.setOrigin}
          onDestination={search.setDestination}
          onCarriers={search.setCarriers}
          onEquipment={search.setEquipment}
          onModes={search.setModes}
          onAdvancedOpenChange={search.setAdvancedOpen}
          onClear={search.clearFilters}
        />
        {search.loading ? (
          <p className="p-4 text-xs text-muted-foreground">Loading rates…</p>
        ) : (
          <RateSearchLayout
            selected={search.selected}
            onClose={search.clearSelection}
            table={
              <RateSearchTable
                items={search.items}
                selectedId={search.selectedId}
                onSelect={search.selectRate}
              />
            }
          />
        )}
      </div>
    </div>
  )
}
