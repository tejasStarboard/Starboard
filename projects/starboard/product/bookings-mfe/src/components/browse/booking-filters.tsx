import { MagnifyingGlassIcon } from "@phosphor-icons/react"
import type { ReactNode } from "react"
import { Input } from "@workspace/ui/components/input"

import { BookingCustomerFilter } from "@/components/browse/booking-customer-filter"
import { BookingModeFilter } from "@/components/browse/booking-mode-filter"
import type { BookingListFilters } from "@/lib/booking-display"

export function BookingFilters({
  filters,
  onChange,
  onApply,
  trailing,
}: {
  filters: BookingListFilters
  onChange: (next: BookingListFilters) => void
  onApply: (next: BookingListFilters) => void
  trailing?: ReactNode
}) {
  return (
    <div className="flex min-w-0 flex-1 flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
      <div className="relative w-full sm:w-64">
        <MagnifyingGlassIcon className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
        <Input
          className="pl-8 font-mono"
          placeholder="Quote ID or Booking ID"
          aria-label="Quote ID or Booking ID"
          value={filters.q}
          onChange={(event) => onChange({ ...filters, q: event.target.value })}
          onBlur={() => onApply(filters)}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault()
              onApply(filters)
            }
          }}
        />
      </div>
      <BookingCustomerFilter
        className="w-full sm:w-56"
        aria-label="Customer"
        value={filters.customer}
        onValueChange={(customer) => {
          onChange({ ...filters, customer })
          onApply({ ...filters, customer })
        }}
      />
      <div className="w-full sm:w-44">
        <BookingModeFilter
          value={filters.mode}
          onValueChange={(mode) => onApply({ ...filters, mode })}
        />
      </div>
      {trailing ? (
        <div className="ml-auto flex shrink-0 items-center">{trailing}</div>
      ) : null}
    </div>
  )
}
