import { CircleDashedIcon } from "@phosphor-icons/react"
import { Link } from "@tanstack/react-router"
import type { BookingRow, BookingStatus } from "@workspace/bookings"
import { Badge } from "@workspace/ui/components/badge"
import { cn } from "@workspace/ui/lib/utils"

import { BookingOwnerAvatar } from "@/components/shared/booking-owner-avatar"
import { BookingStatusSelect } from "@/components/shared/booking-status-select"
import {
  bookingShortId,
  bookingTitle,
  formatShortDate,
  modeLabel,
} from "@/lib/booking-display"

function stopRowNav(event: React.SyntheticEvent) {
  event.stopPropagation()
}

export function BookingIssueRow({
  item,
  onOpen,
  onStatusChange,
}: {
  item: BookingRow
  onOpen: (bookingId: string) => void
  onStatusChange: (bookingId: string, status: BookingStatus) => Promise<void>
}) {
  const mode = modeLabel(item.mode)
  const date =
    formatShortDate(item.updatedAt) || formatShortDate(item.createdAt)

  return (
    <div
      role="button"
      tabIndex={0}
      className={cn(
        "group flex w-full items-center gap-2 border-b px-3 py-1.5 text-left transition-colors",
        "hover:bg-muted/40 focus-visible:bg-muted/40 focus-visible:outline-none"
      )}
      onClick={() => onOpen(item.id)}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault()
          onOpen(item.id)
        }
      }}
    >
      <div className="shrink-0" onClick={stopRowNav} onKeyDown={stopRowNav}>
        <BookingStatusSelect
          status={item.status}
          onStatusChange={(status) => onStatusChange(item.id, status)}
        />
      </div>
      <span className="w-14 shrink-0 font-mono text-xs text-muted-foreground">
        {bookingShortId(item)}
      </span>
      <div className="flex min-w-0 flex-1 items-center gap-2">
        <Link
          to="/$bookingId"
          params={{ bookingId: item.id }}
          className="truncate text-sm font-medium hover:underline focus-visible:underline focus-visible:outline-none"
          onClick={stopRowNav}
          onKeyDown={stopRowNav}
        >
          {bookingTitle(item)}
        </Link>
        {mode ? (
          <Badge variant="outline" className="hidden shrink-0 sm:inline-flex">
            {mode}
          </Badge>
        ) : null}
        <span className="hidden truncate text-xs text-muted-foreground md:inline">
          {item.carrierSlug}
        </span>
      </div>
      <div
        className="flex size-6 shrink-0 items-center justify-center"
        title={item.ownerName?.trim() || "Unassigned"}
      >
        {item.ownerUserId || item.ownerName ? (
          <BookingOwnerAvatar name={item.ownerName} className="size-5" />
        ) : (
          <CircleDashedIcon
            className="size-4 text-muted-foreground"
            aria-hidden
          />
        )}
      </div>
      <span className="w-14 shrink-0 text-right text-xs text-muted-foreground tabular-nums">
        {date || "—"}
      </span>
    </div>
  )
}
