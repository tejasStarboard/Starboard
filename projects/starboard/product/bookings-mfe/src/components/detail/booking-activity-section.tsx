import {
  BOOKING_STATUS_LABELS,
  type BookingAmendment,
} from "@workspace/bookings"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@workspace/ui/components/empty"
import {
  Item,
  ItemActions,
  ItemContent,
  ItemGroup,
  ItemDescription,
  ItemMedia,
  ItemTitle,
} from "@workspace/ui/components/item"

import { BookingOwnerAvatar } from "@/components/shared/booking-owner-avatar"
import { BookingStatusIcon } from "@/components/shared/booking-status-icon"

const activityDateTime = new Intl.DateTimeFormat(undefined, {
  day: "2-digit",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
})

function formatActivityDateTime(value: string): string {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return activityDateTime.format(date)
}

function actorName(
  createdByUserId: string | null,
  ownerUserId: string | null,
  ownerName: string | null
): string {
  if (!createdByUserId) return "System"
  if (ownerUserId && createdByUserId === ownerUserId) {
    return ownerName?.trim() || createdByUserId
  }
  return createdByUserId
}

export function BookingActivitySection({
  amendments,
  ownerUserId,
  ownerName,
}: {
  amendments: BookingAmendment[]
  ownerUserId: string | null
  ownerName: string | null
}) {
  if (amendments.length === 0) {
    return (
      <Empty className="border-0 p-2">
        <EmptyHeader>
          <EmptyTitle>No amendments yet</EmptyTitle>
          <EmptyDescription>
            Booking changes appear here after you save.
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    )
  }

  return (
    <ItemGroup className="gap-0">
      {amendments.map((item) => {
        const actor = actorName(item.createdByUserId, ownerUserId, ownerName)
        return (
          <Item
            key={item.id}
            size="xs"
            className="border-b border-border/60 px-1 py-2 last:border-b-0"
          >
            <ItemMedia>
              <BookingOwnerAvatar name={actor} className="size-5 text-[10px]" />
            </ItemMedia>
            <ItemContent className="min-w-0 gap-0">
              <ItemTitle className="flex items-center gap-1.5">
                <BookingStatusIcon status={item.status} className="size-3.5" />
                <span>Rev {item.revision}</span>
                <span>{BOOKING_STATUS_LABELS[item.status]}</span>
              </ItemTitle>
              <ItemDescription className="truncate">
                {item.reason?.trim() || actor}
              </ItemDescription>
            </ItemContent>
            <ItemActions>
              <span className="text-xs text-muted-foreground tabular-nums">
                {formatActivityDateTime(item.createdAt)}
              </span>
            </ItemActions>
          </Item>
        )
      })}
    </ItemGroup>
  )
}
