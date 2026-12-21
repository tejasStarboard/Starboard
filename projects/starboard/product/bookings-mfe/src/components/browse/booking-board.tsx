import {
  BOOKING_STATUS_LABELS,
  canCancelBooking,
  canConfirmBooking,
  type BookingRow,
  type BookingStatus,
} from "@workspace/bookings"
import { Skeleton } from "@workspace/ui/components/skeleton"
import { cn } from "@workspace/ui/lib/utils"
import { useState } from "react"

import {
  BOOKING_DND_MIME,
  BookingBoardCard,
} from "@/components/browse/booking-board-card"
import { visibleBookingStatuses } from "@/lib/booking-display"

export function BookingBoard({
  items,
  statusCounts,
  visibleStatuses,
  loading,
  emptyMessage,
  onOpen,
  onConfirm,
  onCancel,
  onStatusChange,
}: {
  items: BookingRow[]
  statusCounts: Record<string, number>
  visibleStatuses: readonly string[]
  loading?: boolean
  emptyMessage: string
  onOpen: (bookingId: string) => void
  onConfirm: (bookingId: string) => Promise<void>
  onCancel: (bookingId: string) => Promise<void>
  onStatusChange: (bookingId: string, status: BookingStatus) => Promise<void>
}) {
  const columns = visibleBookingStatuses(visibleStatuses)
  const [draggingId, setDraggingId] = useState<string | null>(null)
  const [draggingFrom, setDraggingFrom] = useState<string | null>(null)
  const [overStatus, setOverStatus] = useState<BookingStatus | null>(null)

  function clearDrag() {
    setDraggingId(null)
    setDraggingFrom(null)
    setOverStatus(null)
  }

  async function dropOnStatus(
    status: BookingStatus,
    dataTransfer: DataTransfer
  ) {
    const bookingId =
      dataTransfer.getData(BOOKING_DND_MIME) ||
      dataTransfer.getData("text/plain")
    const from = items.find((item) => item.id === bookingId)
    clearDrag()
    if (!from || from.status === status) return
    if (status === "confirmed" && canConfirmBooking(from.status)) {
      await onConfirm(from.id)
      return
    }
    if (status === "cancelled" && canCancelBooking(from.status)) {
      await onCancel(from.id)
    }
  }

  if (loading) {
    return (
      <div className="flex h-full min-h-0 gap-3 overflow-x-auto">
        {columns.map((status) => (
          <div
            key={status}
            className="flex h-full w-[min(18rem,calc(100vw-2.5rem))] shrink-0 flex-col gap-2"
          >
            <Skeleton className="h-5 w-32" />
            <Skeleton className="min-h-0 w-full flex-1" />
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
    <div className="flex h-full min-h-0 gap-3 overflow-x-auto">
      {columns.map((status) => {
        const columnItems = items.filter((item) => item.status === status)
        const isOver =
          overStatus === status && draggingId != null && draggingFrom !== status
        return (
          <div
            key={status}
            className={cn(
              "flex h-full min-h-0 w-[min(18rem,calc(100vw-2.5rem))] shrink-0 flex-col gap-2 border bg-muted/20 p-3 transition-colors",
              isOver && "border-foreground/40 bg-muted/40"
            )}
            onDragEnter={(event) => {
              event.preventDefault()
              if (draggingId) setOverStatus(status)
            }}
            onDragOver={(event) => {
              event.preventDefault()
              event.dataTransfer.dropEffect = "move"
              if (draggingId) setOverStatus(status)
            }}
            onDrop={(event) => {
              event.preventDefault()
              void dropOnStatus(status, event.dataTransfer)
            }}
          >
            <div className="flex shrink-0 items-center justify-between gap-2 px-1 py-1">
              <span className="text-xs font-medium">
                {BOOKING_STATUS_LABELS[status]}
              </span>
              <span className="text-xs text-muted-foreground tabular-nums">
                {columnItems.length}
                {(statusCounts[status] ?? 0) > columnItems.length
                  ? ` / ${statusCounts[status]}`
                  : ""}
              </span>
            </div>
            <div className="flex min-h-0 flex-1 flex-col gap-2.5 overflow-y-auto">
              {columnItems.map((item) => (
                <BookingBoardCard
                  key={item.id}
                  item={item}
                  dragging={draggingId === item.id}
                  onOpen={onOpen}
                  onStatusChange={onStatusChange}
                  onDragStartCard={(bookingId, fromStatus) => {
                    setDraggingId(bookingId)
                    setDraggingFrom(fromStatus)
                  }}
                  onDragEndCard={clearDrag}
                />
              ))}
              {columnItems.length === 0 ? (
                <p className="px-1 py-6 text-center text-xs text-muted-foreground">
                  {isOver ? "Drop here" : "No bookings"}
                </p>
              ) : null}
            </div>
          </div>
        )
      })}
    </div>
  )
}
