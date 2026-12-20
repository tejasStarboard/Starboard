import { EyeIcon } from "@phosphor-icons/react"
import {
  BOOKING_STATUSES,
  BOOKING_STATUS_LABELS,
  type BookingStatus,
} from "@workspace/bookings"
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
  nextVisibleBookingStatuses,
  visibleBookingStatuses,
} from "@/lib/booking-display"

export function BookingStatusVisibility({
  selected,
  onSelectedChange,
}: {
  selected: readonly string[]
  onSelectedChange: (status: BookingStatus[]) => void
}) {
  const visible = visibleBookingStatuses(selected)
  const visibleSet = new Set(visible)
  const allVisible = visible.length === BOOKING_STATUSES.length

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
          {BOOKING_STATUSES.map((status) => (
            <DropdownMenuCheckboxItem
              key={status}
              checked={visibleSet.has(status)}
              closeOnClick={false}
              onCheckedChange={(checked) => {
                onSelectedChange(
                  nextVisibleBookingStatuses(selected, status, Boolean(checked))
                )
              }}
            >
              {BOOKING_STATUS_LABELS[status]}
            </DropdownMenuCheckboxItem>
          ))}
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
