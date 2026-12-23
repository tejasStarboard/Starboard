import {
  ArrowsDownUpIcon,
  BoatIcon,
  CalendarBlankIcon,
  FunnelIcon,
} from "@phosphor-icons/react"
import { Button } from "@workspace/ui/components/button"
import { Calendar } from "@workspace/ui/components/calendar"
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@workspace/ui/components/command"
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
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@workspace/ui/components/popover"
import { useState } from "react"

import type {
  RateSort,
  RateSortDirection,
  RateSortKey,
} from "@/lib/rate-offer-sort"
import { isoDay } from "@/lib/spot-rate-search"

const SORT_KEYS: Array<{ value: RateSortKey; label: string }> = [
  { value: "price", label: "Price" },
  { value: "transit", label: "Transit time" },
  { value: "departure", label: "Departure date" },
]

const shortDay = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
})

export function DepartsFromPicker({
  value,
  onChange,
}: {
  value: string
  onChange: (day: string) => void
}) {
  const [open, setOpen] = useState(false)
  const selected = new Date(`${value}T00:00:00`)

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={
          <Button type="button" variant="outline" size="sm" className="gap-1.5">
            <CalendarBlankIcon className="size-3.5" />
            Departs from {shortDay.format(selected)}
          </Button>
        }
      />
      <PopoverContent align="end" className="w-auto p-0">
        <Calendar
          mode="single"
          selected={selected}
          defaultMonth={selected}
          disabled={{ before: new Date(`${isoDay(new Date())}T00:00:00`) }}
          onSelect={(day) => {
            if (!day) return
            setOpen(false)
            onChange(isoDay(day))
          }}
        />
      </PopoverContent>
    </Popover>
  )
}

export function CarrierFilterMenu({
  value,
  carriers,
  onChange,
}: {
  value: string
  carriers: readonly string[]
  onChange: (carrier: string) => void
}) {
  const [open, setOpen] = useState(false)
  const label = value ? `Carrier: ${value}` : "Filter by carrier"

  function choose(carrier: string) {
    onChange(carrier)
    setOpen(false)
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={
          <Button
            type="button"
            variant={value ? "default" : "outline"}
            size="icon-sm"
            aria-label={label}
            title={label}
          >
            <BoatIcon />
          </Button>
        }
      />
      <PopoverContent align="end" className="w-56 p-0">
        <Command>
          <CommandInput placeholder="Search carriers" />
          <CommandList>
            <CommandEmpty>No carriers found.</CommandEmpty>
            <CommandGroup>
              <CommandItem data-checked={!value} onSelect={() => choose("")}>
                All carriers
              </CommandItem>
              {carriers.map((carrier) => (
                <CommandItem
                  key={carrier}
                  value={carrier}
                  data-checked={carrier === value}
                  onSelect={() => choose(carrier)}
                >
                  {carrier}
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  )
}

export function RateFilterMenu({
  spotOnly,
  onSpotOnly,
  directOnly,
  onDirectOnly,
}: {
  spotOnly: boolean
  onSpotOnly: (next: boolean) => void
  directOnly: boolean
  onDirectOnly: (next: boolean) => void
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            type="button"
            variant={spotOnly || directOnly ? "default" : "outline"}
            size="icon-sm"
            aria-label="Filters"
            title="Filters"
          >
            <FunnelIcon />
          </Button>
        }
      />
      <DropdownMenuContent align="end" className="min-w-44">
        <DropdownMenuCheckboxItem
          checked={spotOnly}
          onCheckedChange={onSpotOnly}
        >
          Spot only
        </DropdownMenuCheckboxItem>
        <DropdownMenuCheckboxItem
          checked={directOnly}
          onCheckedChange={onDirectOnly}
        >
          Direct only
        </DropdownMenuCheckboxItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

export function RateSortMenu({
  sort,
  departures,
  onChange,
}: {
  sort: RateSort
  /** Only sailings have a departure date to order by. */
  departures: boolean
  onChange: (sort: RateSort) => void
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            type="button"
            variant="outline"
            size="icon-sm"
            aria-label="Sort rates"
            title="Sort rates"
          >
            <ArrowsDownUpIcon />
          </Button>
        }
      />
      <DropdownMenuContent align="end" className="min-w-44">
        <DropdownMenuGroup>
          <DropdownMenuLabel>Sort by</DropdownMenuLabel>
          <DropdownMenuRadioGroup
            value={sort.key}
            onValueChange={(key: RateSortKey) => onChange({ ...sort, key })}
          >
            {SORT_KEYS.filter(
              (option) => departures || option.value !== "departure"
            ).map((option) => (
              <DropdownMenuRadioItem key={option.value} value={option.value}>
                {option.label}
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuGroup>
          <DropdownMenuLabel>Direction</DropdownMenuLabel>
          <DropdownMenuRadioGroup
            value={sort.direction}
            onValueChange={(direction: RateSortDirection) =>
              onChange({ ...sort, direction })
            }
          >
            <DropdownMenuRadioItem value="asc">Ascending</DropdownMenuRadioItem>
            <DropdownMenuRadioItem value="desc">
              Descending
            </DropdownMenuRadioItem>
          </DropdownMenuRadioGroup>
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
