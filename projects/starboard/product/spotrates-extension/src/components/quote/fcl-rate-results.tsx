import { ArrowsDownUpIcon, FunnelIcon } from "@phosphor-icons/react"
import { Button } from "@workspace/ui/components/button"
import { DateRangePickerInput } from "@workspace/ui/components/date-range-picker-input"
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select"
import { FclRateCard } from "@/components/quote/fcl-rate-card"
import { PortSubstitutions } from "@/components/quote/port-substitutions"
import { useFclRateList, type DepartureRange } from "@/hooks/use-fcl-rate-list"
import type { FclRateSearchResult } from "@/rates/fcl/types"
import {
  RATE_PAGE_SIZES,
  RATE_SORT_DIRECTION_LABELS,
  RATE_SORT_DIRECTIONS,
  RATE_SORT_FIELD_LABELS,
  RATE_SORT_FIELDS,
  RATE_SORT_LABELS,
} from "@/rates/fcl/view"

type FclRateResultsProps = {
  result: Pick<FclRateSearchResult, "offers" | "substitutions">
  searching: boolean
  range: DepartureRange
  onRangeChange: (range: DepartureRange) => void
}

const PAGE_SIZE_ITEMS = RATE_PAGE_SIZES.map((value) => ({
  value: String(value),
  label: `${value} per page`,
}))

export function FclRateResults({
  result,
  searching,
  range,
  onRangeChange,
}: FclRateResultsProps) {
  const list = useFclRateList(result.offers, range, onRangeChange)

  const substitutions = result.substitutions ?? []

  if (result.offers.length === 0) {
    return (
      <div className="flex flex-col gap-3">
        <PortSubstitutions items={substitutions} />
        {searching ? null : (
          <p className="text-sm text-muted-foreground">No sailings</p>
        )}
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-3">
      <PortSubstitutions items={substitutions} />
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-sm font-medium">Sailings</h2>
        <p className="text-xs text-muted-foreground tabular-nums">
          {list.visibleOffers.length} of {result.offers.length} sailings
        </p>
      </div>

      <div className="flex items-center gap-1.5">
        <DateRangePickerInput
          startDate={list.fromDate}
          endDate={list.toDate}
          variant="ghost"
          opens="right"
          placeholder="Any departure date"
          aria-label="Departure dates"
          className="h-8 flex-1 text-left"
          onRangeChange={list.changeDateRange}
        />
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <Button
                type="button"
                size="icon"
                variant={list.filtersActive ? "default" : "outline"}
                aria-label={list.filterLabel}
                title={list.filterLabel}
              />
            }
          >
            <FunnelIcon />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="min-w-44">
            <DropdownMenuGroup>
              <DropdownMenuLabel>Filter</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuCheckboxItem
                checked={list.directOnly}
                closeOnClick={false}
                onCheckedChange={list.changeDirectOnly}
              >
                Direct only
              </DropdownMenuCheckboxItem>
              <DropdownMenuCheckboxItem
                checked={list.availableOnly}
                closeOnClick={false}
                onCheckedChange={list.changeAvailableOnly}
              >
                Available only
              </DropdownMenuCheckboxItem>
            </DropdownMenuGroup>
          </DropdownMenuContent>
        </DropdownMenu>
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <Button
                type="button"
                size="icon"
                variant="outline"
                aria-label={`Sort: ${RATE_SORT_LABELS[list.sort]}`}
                title={`Sort: ${RATE_SORT_LABELS[list.sort]}`}
              />
            }
          >
            <ArrowsDownUpIcon />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="min-w-44">
            <DropdownMenuGroup>
              <DropdownMenuLabel>Sort by</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuRadioGroup
                value={list.sortField}
                onValueChange={list.changeSortField}
              >
                {RATE_SORT_FIELDS.map((value) => (
                  <DropdownMenuRadioItem
                    key={value}
                    value={value}
                    closeOnClick={false}
                  >
                    {RATE_SORT_FIELD_LABELS[value]}
                  </DropdownMenuRadioItem>
                ))}
              </DropdownMenuRadioGroup>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuGroup>
              <DropdownMenuLabel>Direction</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuRadioGroup
                value={list.sortDirection}
                onValueChange={list.changeSortDirection}
              >
                {RATE_SORT_DIRECTIONS.map((value) => (
                  <DropdownMenuRadioItem
                    key={value}
                    value={value}
                    closeOnClick={false}
                  >
                    {RATE_SORT_DIRECTION_LABELS[value]}
                  </DropdownMenuRadioItem>
                ))}
              </DropdownMenuRadioGroup>
            </DropdownMenuGroup>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {list.visibleOffers.length === 0 ? (
        searching ? null : (
          <p className="text-sm text-muted-foreground">
            No sailings match these filters
          </p>
        )
      ) : (
        <div className="flex flex-col gap-2">
          {list.pageOffers.map((offer) => (
            <FclRateCard key={offer.offerId} offer={offer} />
          ))}
        </div>
      )}

      {list.visibleOffers.length > 0 ? (
        <div className="flex flex-col gap-2 border-t border-border pt-3">
          <div className="flex items-center justify-between gap-2">
            <Select
              items={PAGE_SIZE_ITEMS}
              value={String(list.pageSize)}
              onValueChange={list.changePageSize}
            >
              <SelectTrigger
                size="sm"
                className="w-32"
                aria-label="Sailings per page"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent align="start" alignItemWithTrigger={false}>
                {PAGE_SIZE_ITEMS.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="text-xs text-muted-foreground tabular-nums">
              {list.rangeStart}–{list.rangeEnd} of {list.visibleOffers.length}
            </p>
          </div>
          <div className="flex items-center justify-between gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={list.currentPage <= 1}
              onClick={list.previousPage}
            >
              Previous
            </Button>
            <p className="text-xs tabular-nums">
              Page {list.currentPage} of {list.totalPages}
            </p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={list.currentPage >= list.totalPages}
              onClick={list.nextPage}
            >
              Next
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  )
}
