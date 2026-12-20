import { CircleDashedIcon } from "@phosphor-icons/react"
import { Link } from "@tanstack/react-router"
import type { BookingRow, BookingStatus } from "@workspace/bookings"
import { Badge } from "@workspace/ui/components/badge"
import { Card, CardContent } from "@workspace/ui/components/card"

import { BookingOwnerAvatar } from "@/components/shared/booking-owner-avatar"
import { BookingStatusSelect } from "@/components/shared/booking-status-select"
import {
  bookingShortId,
  bookingTitle,
  formatShortDate,
  modeLabel,
} from "@/lib/booking-display"

export const BOOKING_DND_MIME = "application/x-booking-id"

function stopCardNav(event: React.SyntheticEvent) {
  event.stopPropagation()
}

export function BookingBoardCard({
  item,
  dragging,
  onOpen,
  onStatusChange,
  onDragStartCard,
  onDragEndCard,
}: {
  item: BookingRow
  dragging?: boolean
  onOpen: (bookingId: string) => void
  onStatusChange: (bookingId: string, status: BookingStatus) => Promise<void>
  onDragStartCard: (bookingId: string, status: string) => void
  onDragEndCard: () => void
}) {
  const mode = modeLabel(item.mode)
  const date = formatShortDate(item.updatedAt)

  return (
    <Card
      size="sm"
      role="button"
      tabIndex={0}
      draggable
      aria-grabbed={dragging}
      className={
        dragging
          ? "cursor-grabbing gap-2 border border-border bg-background opacity-40 shadow-none ring-0"
          : "cursor-grab gap-2 border border-border bg-background shadow-none ring-0 transition-colors hover:bg-muted/40 focus-visible:bg-muted/40 focus-visible:outline-none active:cursor-grabbing"
      }
      onDragStart={(event) => {
        const target = event.target as HTMLElement | null
        if (target?.closest("[data-no-dnd]")) {
          event.preventDefault()
          return
        }
        event.dataTransfer.setData(BOOKING_DND_MIME, item.id)
        event.dataTransfer.setData("text/plain", item.id)
        event.dataTransfer.effectAllowed = "move"
        onDragStartCard(item.id, item.status)
      }}
      onDragEnd={onDragEndCard}
      onClick={() => onOpen(item.id)}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault()
          onOpen(item.id)
        }
      }}
    >
      <CardContent className="flex flex-col gap-2">
        <div className="flex items-start justify-between gap-2">
          <div className="flex min-w-0 items-center gap-1.5">
            <div data-no-dnd onClick={stopCardNav} onKeyDown={stopCardNav}>
              <BookingStatusSelect
                status={item.status}
                onStatusChange={(status) => onStatusChange(item.id, status)}
              />
            </div>
            <span className="font-mono text-xs text-muted-foreground">
              {bookingShortId(item)}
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
        </div>
        <Link
          to="/$bookingId"
          params={{ bookingId: item.id }}
          data-no-dnd
          className="line-clamp-2 text-sm leading-snug font-medium hover:underline focus-visible:underline focus-visible:outline-none"
          onClick={stopCardNav}
          onKeyDown={stopCardNav}
        >
          {bookingTitle(item)}
        </Link>
        <div className="flex flex-wrap items-center gap-1.5">
          {mode ? (
            <Badge variant="outline" className="text-xs">
              {mode}
            </Badge>
          ) : null}
          <span className="text-xs text-muted-foreground">
            {item.carrierSlug}
          </span>
          {date ? (
            <span className="ml-auto text-xs text-muted-foreground tabular-nums">
              {date}
            </span>
          ) : null}
        </div>
      </CardContent>
    </Card>
  )
}
