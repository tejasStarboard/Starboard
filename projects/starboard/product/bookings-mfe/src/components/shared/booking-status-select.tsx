import {
  BOOKING_STATUS_LABELS,
  BOOKING_STATUSES,
  canCancelBooking,
  canConfirmBooking,
  isBookingStatus,
  type BookingStatus,
} from "@workspace/bookings"
import { Button } from "@workspace/ui/components/button"
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@workspace/ui/components/command"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@workspace/ui/components/popover"
import { cn } from "@workspace/ui/lib/utils"

import { BookingStatusIcon } from "@/components/shared/booking-status-icon"
import { useAsyncSelectAction } from "@/hooks/use-async-select-action"
import { statusLabel } from "@/lib/booking-display"

function canMoveTo(from: string, to: BookingStatus): boolean {
  if (!isBookingStatus(from) || from === to) return from === to
  if (to === "confirmed") return canConfirmBooking(from)
  if (to === "cancelled") return canCancelBooking(from)
  return false
}

export function BookingStatusSelect({
  status,
  disabled = false,
  variant = "icon",
  onStatusChange,
}: {
  status: string
  disabled?: boolean
  /** `icon` = status glyph; `field` = label for property rows. */
  variant?: "icon" | "field"
  onStatusChange: (status: BookingStatus) => void | Promise<void>
}) {
  const { open, setOpen, pending, run } = useAsyncSelectAction()
  const label = statusLabel(status)

  function selectStatus(next: BookingStatus) {
    if (next === status || !canMoveTo(status, next)) {
      setOpen(false)
      return
    }
    run(() => onStatusChange(next))
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        disabled={disabled || pending}
        render={
          <Button
            type="button"
            variant="ghost"
            size={variant === "icon" ? "icon-xs" : "sm"}
            className={cn(
              "shrink-0 text-foreground",
              variant === "icon" && "size-6",
              variant === "field" &&
                "h-7 justify-end gap-1.5 px-1.5 font-medium shadow-none"
            )}
            aria-label={`Status: ${label}`}
          />
        }
      >
        {variant === "icon" ? <BookingStatusIcon status={status} /> : null}
        {variant === "field" ? <span className="truncate">{label}</span> : null}
      </PopoverTrigger>
      <PopoverContent
        align="start"
        sideOffset={4}
        className="w-56 gap-0 overflow-hidden rounded-md p-0"
      >
        <Command>
          <CommandInput placeholder="Change status..." />
          <CommandList>
            <CommandEmpty>No status found.</CommandEmpty>
            <CommandGroup>
              {BOOKING_STATUSES.map((option) => {
                const selected = option === status
                const allowed = selected || canMoveTo(status, option)
                return (
                  <CommandItem
                    key={option}
                    value={`${BOOKING_STATUS_LABELS[option]} ${option}`}
                    data-checked={selected || undefined}
                    disabled={pending || !allowed}
                    onSelect={() => selectStatus(option)}
                  >
                    <BookingStatusIcon status={option} />
                    <span className="flex-1 truncate">
                      {BOOKING_STATUS_LABELS[option]}
                    </span>
                  </CommandItem>
                )
              })}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  )
}
