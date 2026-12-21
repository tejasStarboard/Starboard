import type { QuoteStatus } from "@workspace/quotes"
import { Skeleton } from "@workspace/ui/components/skeleton"
import { useState } from "react"

import { QuoteBoardColumn } from "@/components/browse/quote-board-column"
import { QUOTE_DND_MIME } from "@/components/browse/quote-board-card"
import type { QuoteOwnerOption } from "@/components/shared/quote-owner-select"
import { visibleQuoteStatuses } from "@/lib/quote-display"
import type { QuoteListFilters } from "@/lib/quotes-api"

type QuoteBoardProps = {
  filters: QuoteListFilters
  statusCounts: Record<string, number>
  owners: QuoteOwnerOption[]
  total: number
  loading?: boolean
  emptyMessage: string
  onOpen: (quoteId: string) => void
  onStatusChange: (quoteId: string, status: QuoteStatus) => Promise<void>
  onOwnerChange: (quoteId: string, ownerUserId: string | null) => Promise<void>
  onSend?: (quoteId: string) => Promise<void>
  onMarkOutcome?: (
    quoteId: string,
    status: "won" | "loss" | "expired"
  ) => Promise<void>
  onRevise?: (quoteId: string) => Promise<void>
  onCreateBooking?: (quoteId: string) => Promise<void>
}

function readDraggedQuoteId(dataTransfer: DataTransfer): string | null {
  return (
    dataTransfer.getData(QUOTE_DND_MIME) ||
    dataTransfer.getData("text/plain") ||
    null
  )
}

export function QuoteBoard({
  filters,
  statusCounts,
  owners,
  total,
  loading = false,
  emptyMessage,
  onOpen,
  onStatusChange,
  onOwnerChange,
  onSend,
  onMarkOutcome,
  onRevise,
  onCreateBooking,
}: QuoteBoardProps) {
  const columns = visibleQuoteStatuses(filters.status ?? [])
  const [draggingId, setDraggingId] = useState<string | null>(null)
  const [draggingFrom, setDraggingFrom] = useState<string | null>(null)
  const [overStatus, setOverStatus] = useState<QuoteStatus | null>(null)
  const [moveMessage, setMoveMessage] = useState("")
  function clearDragState() {
    setDraggingId(null)
    setDraggingFrom(null)
    setOverStatus(null)
  }

  async function dropOnStatus(status: QuoteStatus, dataTransfer: DataTransfer) {
    const quoteId = readDraggedQuoteId(dataTransfer)
    const fromStatus = draggingFrom
    clearDragState()
    if (!quoteId) return
    if (!fromStatus || fromStatus === status) return
    await onStatusChange(quoteId, status)
  }

  if (loading) {
    return (
      <div className="flex h-full min-h-0 gap-3 overflow-x-auto">
        {columns.slice(0, 4).map((status) => (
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

  if (total === 0) {
    return (
      <div className="flex h-full min-h-0 items-center justify-center border px-4 text-center text-sm text-muted-foreground">
        {emptyMessage}
      </div>
    )
  }

  return (
    <div className="flex h-full min-h-0 flex-col gap-2">
      <div className="sr-only" aria-live="polite">
        {moveMessage}
      </div>
      <div className="flex min-h-0 flex-1 gap-3 overflow-x-auto">
        {columns.map((status) => (
          <QuoteBoardColumn
            key={status}
            status={status}
            filters={filters}
            total={statusCounts[status] ?? 0}
            owners={owners}
            columns={columns}
            draggingId={draggingId}
            draggingFrom={draggingFrom}
            overStatus={overStatus}
            onOverStatus={setOverStatus}
            onDropStatus={(next, dataTransfer) => {
              void dropOnStatus(next, dataTransfer)
            }}
            onOpen={onOpen}
            onStatusChange={onStatusChange}
            onOwnerChange={onOwnerChange}
            onSend={onSend}
            onMarkOutcome={onMarkOutcome}
            onRevise={onRevise}
            onCreateBooking={onCreateBooking}
            onMoved={setMoveMessage}
            onDragStartCard={(quoteId, fromStatus) => {
              setDraggingId(quoteId)
              setDraggingFrom(fromStatus)
            }}
            onDragEndCard={clearDragState}
          />
        ))}
      </div>
    </div>
  )
}
