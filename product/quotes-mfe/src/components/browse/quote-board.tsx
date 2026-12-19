import {
  FINAL_QUOTE_STATUSES,
  PENDING_QUOTE_STATUSES,
  QUOTE_STATUS_LABELS,
  QUOTE_STATUSES,
  type QuoteStatus,
} from "@workspace/quotes"
import { Skeleton } from "@workspace/ui/components/skeleton"
import { cn } from "@workspace/ui/lib/utils"
import { useMemo, useState } from "react"

import {
  QUOTE_DND_MIME,
  QuoteBoardCard,
} from "@/components/browse/quote-board-card"
import type { QuoteOwnerOption } from "@/components/shared/quote-owner-select"
import type { BrowseView } from "@/lib/quote-display"
import { isKnownStatus } from "@/lib/quote-display"
import type { QuoteListItem } from "@/lib/quotes-api"

type QuoteBoardProps = {
  items: QuoteListItem[]
  statusCounts: Record<string, number>
  view: BrowseView
  owners: QuoteOwnerOption[]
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

function columnsForView(view: BrowseView): readonly QuoteStatus[] {
  if (view === "pending") return PENDING_QUOTE_STATUSES
  if (view === "final") return FINAL_QUOTE_STATUSES
  return QUOTE_STATUSES
}

function readDraggedQuoteId(dataTransfer: DataTransfer): string | null {
  return (
    dataTransfer.getData(QUOTE_DND_MIME) ||
    dataTransfer.getData("text/plain") ||
    null
  )
}

export function QuoteBoard({
  items,
  statusCounts,
  view,
  owners,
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
  const columns = columnsForView(view)
  const [draggingId, setDraggingId] = useState<string | null>(null)
  const [draggingFrom, setDraggingFrom] = useState<string | null>(null)
  const [overStatus, setOverStatus] = useState<QuoteStatus | null>(null)
  const [moveMessage, setMoveMessage] = useState("")

  const byStatus = useMemo(() => {
    const map = new Map<QuoteStatus, QuoteListItem[]>()
    for (const status of columns) map.set(status, [])
    for (const item of items) {
      if (!isKnownStatus(item.status)) continue
      if (!map.has(item.status)) continue
      map.get(item.status)!.push(item)
    }
    return map
  }, [columns, items])

  function clearDragState() {
    setDraggingId(null)
    setDraggingFrom(null)
    setOverStatus(null)
  }

  async function dropOnStatus(status: QuoteStatus, dataTransfer: DataTransfer) {
    const quoteId = readDraggedQuoteId(dataTransfer)
    clearDragState()
    if (!quoteId) return
    const current = items.find((item) => item.id === quoteId)?.status
    if (!current || current === status) return
    await onStatusChange(quoteId, status)
  }

  if (loading) {
    return (
      <div className="flex h-full min-h-0 gap-3 overflow-x-auto">
        {columns.slice(0, 4).map((status) => (
          <div
            key={status}
            className="flex h-full w-72 shrink-0 flex-col gap-2"
          >
            <Skeleton className="h-5 w-32" />
            <Skeleton className="min-h-0 flex-1 w-full" />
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
    <div className="flex h-full min-h-0 flex-col gap-2">
      <p className="px-1 text-xs text-muted-foreground">
        Focus a quote card, then use Left Arrow or Right Arrow to move it to
        the previous or next column.
      </p>
      <div className="sr-only" aria-live="polite">
        {moveMessage}
      </div>
      <div className="flex min-h-0 flex-1 gap-3 overflow-x-auto">
      {columns.map((status) => {
        const columnItems = byStatus.get(status) ?? []
        const total = statusCounts[status] ?? columnItems.length
        const isOver =
          overStatus === status &&
          draggingId != null &&
          draggingFrom !== status

        return (
          <div
            key={status}
            className={cn(
              "flex h-full min-h-0 w-72 shrink-0 flex-col gap-2 rounded-none border bg-muted/20 p-3 transition-colors",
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
            onDragLeave={(event) => {
              const related = event.relatedTarget as Node | null
              if (related && event.currentTarget.contains(related)) return
              setOverStatus((current) => (current === status ? null : current))
            }}
            onDrop={(event) => {
              event.preventDefault()
              void dropOnStatus(status, event.dataTransfer)
            }}
          >
            <div className="flex shrink-0 items-center justify-between gap-2 px-1 py-1">
              <span className="text-xs font-medium">
                {QUOTE_STATUS_LABELS[status]}
              </span>
              <span className="text-xs tabular-nums text-muted-foreground">
                {columnItems.length}
                {total > columnItems.length ? ` / ${total}` : ""}
              </span>
            </div>
            <div className="flex min-h-0 flex-1 flex-col gap-2.5 overflow-y-auto">
              {columnItems.map((item) => (
                <QuoteBoardCard
                  key={item.id}
                  item={item}
                  owners={owners}
                  columns={columns}
                  dragging={draggingId === item.id}
                  onMoved={setMoveMessage}
                  onOpen={onOpen}
                  onStatusChange={onStatusChange}
                  onOwnerChange={onOwnerChange}
                  onSend={onSend}
                  onMarkOutcome={onMarkOutcome}
                  onRevise={onRevise}
                  onCreateBooking={onCreateBooking}
                  onDragStartCard={(quoteId, fromStatus) => {
                    setDraggingId(quoteId)
                    setDraggingFrom(fromStatus)
                  }}
                  onDragEndCard={clearDragState}
                />
              ))}
              {columnItems.length === 0 ? (
                <p
                  className={cn(
                    "px-1 py-6 text-center text-xs text-muted-foreground",
                    isOver && "text-foreground/70"
                  )}
                >
                  {isOver ? "Drop here" : "No quotes"}
                </p>
              ) : null}
            </div>
          </div>
        )
      })}
      </div>
    </div>
  )
}
