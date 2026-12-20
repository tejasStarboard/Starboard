import { CaretDownIcon } from "@phosphor-icons/react"
import {
  BOOKING_STATUS_LABELS,
  type BookingRow,
  type BookingStatus,
} from "@workspace/bookings"
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@workspace/ui/components/collapsible"
import { Skeleton } from "@workspace/ui/components/skeleton"
import { useMemo, useState } from "react"

import { BookingIssueRow } from "@/components/browse/booking-issue-row"
import { visibleBookingStatuses } from "@/lib/booking-display"

export function BookingIssueList({
  items,
  statusCounts,
  visibleStatuses,
  loading,
  emptyMessage,
  onOpen,
  onStatusChange,
}: {
  items: BookingRow[]
  statusCounts: Record<string, number>
  visibleStatuses: readonly string[]
  loading?: boolean
  emptyMessage: string
  onOpen: (bookingId: string) => void
  onStatusChange: (bookingId: string, status: BookingStatus) => Promise<void>
}) {
  const groups = useMemo(() => {
    const visible = visibleBookingStatuses(visibleStatuses)
    return visible
      .map((status) => ({
        status,
        items: items.filter((item) => item.status === status),
        count: statusCounts[status] ?? 0,
      }))
      .filter((group) => group.items.length > 0)
  }, [items, statusCounts, visibleStatuses])
  const [open, setOpen] = useState<Record<string, boolean>>({})

  if (loading) {
    return (
      <div className="flex h-full min-h-0 flex-col gap-2 overflow-hidden border">
        {Array.from({ length: 6 }).map((_, index) => (
          <div key={index} className="flex items-center gap-3 px-3 py-2">
            <Skeleton className="size-4 rounded-full" />
            <Skeleton className="h-4 w-14" />
            <Skeleton className="h-4 flex-1" />
            <Skeleton className="size-5 rounded-full" />
          </div>
        ))}
      </div>
    )
  }

  if (items.length === 0) {
    return (
      <div className="flex h-full min-h-0 items-center justify-center border px-4 text-center text-sm text-muted-foreground">
        {emptyMessage}
      </div>
    )
  }

  return (
    <div className="flex h-full min-h-0 flex-col overflow-y-auto border">
      {groups.map((group) => {
        const isOpen = open[group.status] ?? true
        return (
          <Collapsible
            key={group.status}
            open={isOpen}
            onOpenChange={(next) =>
              setOpen((current) => ({ ...current, [group.status]: next }))
            }
          >
            <CollapsibleTrigger className="sticky top-0 z-10 flex w-full items-center gap-2 border-b bg-muted/30 px-3 py-2 text-left text-xs font-medium hover:bg-muted/50">
              <CaretDownIcon
                className={`size-3.5 text-muted-foreground transition-transform ${isOpen ? "" : "-rotate-90"}`}
              />
              <span>
                {BOOKING_STATUS_LABELS[group.status as BookingStatus]}
              </span>
              <span className="text-muted-foreground tabular-nums">
                {group.items.length}
                {group.count > group.items.length ? ` / ${group.count}` : ""}
              </span>
            </CollapsibleTrigger>
            <CollapsibleContent>
              {group.items.map((item) => (
                <BookingIssueRow
                  key={item.id}
                  item={item}
                  onOpen={onOpen}
                  onStatusChange={onStatusChange}
                />
              ))}
            </CollapsibleContent>
          </Collapsible>
        )
      })}
    </div>
  )
}
