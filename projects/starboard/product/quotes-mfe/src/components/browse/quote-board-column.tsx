import { QUOTE_STATUS_LABELS, type QuoteStatus } from "@workspace/quotes"
import { Skeleton } from "@workspace/ui/components/skeleton"
import { cn } from "@workspace/ui/lib/utils"
import { useEffect, useMemo, useRef } from "react"

import { QuoteBoardCard } from "@/components/browse/quote-board-card"
import { useQuoteBoardColumn } from "@/hooks/use-quote-board-column"
import type { QuoteOwnerOption } from "@/components/shared/quote-owner-select"
import type { QuoteListFilters, QuoteListItem } from "@/lib/quotes-api"

type QuoteBoardColumnProps = {
  status: QuoteStatus
  filters: QuoteListFilters
  total: number
  owners: QuoteOwnerOption[]
  columns: readonly QuoteStatus[]
  draggingId: string | null
  draggingFrom: string | null
  overStatus: QuoteStatus | null
  onOverStatus: (status: QuoteStatus | null) => void
  onDropStatus: (status: QuoteStatus, dataTransfer: DataTransfer) => void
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
  onMoved: (message: string) => void
  onDragStartCard: (quoteId: string, fromStatus: string) => void
  onDragEndCard: () => void
}

export function QuoteBoardColumn({
  status,
  filters,
  total,
  owners,
  columns,
  draggingId,
  draggingFrom,
  overStatus,
  onOverStatus,
  onDropStatus,
  onOpen,
  onStatusChange,
  onOwnerChange,
  onSend,
  onMarkOutcome,
  onRevise,
  onCreateBooking,
  onMoved,
  onDragStartCard,
  onDragEndCard,
}: QuoteBoardColumnProps) {
  const selected = filters.status ?? []
  const inFilter = selected.length === 0 || selected.includes(status)
  const query = useQuoteBoardColumn(filters, status, inFilter)
  const items = useMemo(
    () => query.data?.pages.flatMap((page) => page.items) ?? [],
    [query.data]
  )
  const columnTotal = query.data?.pages[0]?.total ?? (inFilter ? total : 0)
  const scrollRef = useRef<HTMLDivElement>(null)
  const sentinelRef = useRef<HTMLDivElement>(null)
  const sentinelIndex = items.length === 0 ? -1 : Math.max(0, items.length - 2)
  const isOver =
    overStatus === status && draggingId != null && draggingFrom !== status

  useEffect(() => {
    const root = scrollRef.current
    const target = sentinelRef.current
    if (!root || !target || !query.hasNextPage || query.isFetchingNextPage) {
      return
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          void query.fetchNextPage()
        }
      },
      { root, threshold: 0.1 }
    )
    observer.observe(target)
    return () => observer.disconnect()
  }, [
    items.length,
    query.fetchNextPage,
    query.hasNextPage,
    query.isFetchingNextPage,
  ])

  return (
    <div
      className={cn(
        "flex h-full min-h-0 w-[min(18rem,calc(100vw-2.5rem))] shrink-0 flex-col gap-2 rounded-none border bg-muted/20 p-3 transition-colors",
        isOver && "border-foreground/40 bg-muted/40"
      )}
      onDragEnter={(event) => {
        event.preventDefault()
        if (draggingId) onOverStatus(status)
      }}
      onDragOver={(event) => {
        event.preventDefault()
        event.dataTransfer.dropEffect = "move"
        if (draggingId) onOverStatus(status)
      }}
      onDragLeave={(event) => {
        const related = event.relatedTarget as Node | null
        if (related && event.currentTarget.contains(related)) return
        if (overStatus === status) onOverStatus(null)
      }}
      onDrop={(event) => {
        event.preventDefault()
        onDropStatus(status, event.dataTransfer)
      }}
    >
      <div className="flex shrink-0 items-center justify-between gap-2 px-1 py-1">
        <span className="text-xs font-medium">
          {QUOTE_STATUS_LABELS[status]}
        </span>
        <span className="text-xs text-muted-foreground tabular-nums">
          {items.length}
          {columnTotal > items.length ? ` / ${columnTotal}` : ""}
        </span>
      </div>
      <div
        ref={scrollRef}
        className="flex min-h-0 flex-1 flex-col gap-2.5 overflow-y-auto"
      >
        {query.isLoading
          ? Array.from({ length: 3 }, (_, index) => (
              <Skeleton key={index} className="h-24 w-full" />
            ))
          : items.map((item: QuoteListItem, index: number) => (
              <div
                key={item.id}
                ref={index === sentinelIndex ? sentinelRef : undefined}
              >
                <QuoteBoardCard
                  item={item}
                  owners={owners}
                  columns={columns}
                  dragging={draggingId === item.id}
                  onMoved={onMoved}
                  onOpen={onOpen}
                  onStatusChange={onStatusChange}
                  onOwnerChange={onOwnerChange}
                  onSend={onSend}
                  onMarkOutcome={onMarkOutcome}
                  onRevise={onRevise}
                  onCreateBooking={onCreateBooking}
                  onDragStartCard={onDragStartCard}
                  onDragEndCard={onDragEndCard}
                />
              </div>
            ))}
        {query.isFetchingNextPage ? <Skeleton className="h-24 w-full" /> : null}
        {!query.isLoading && items.length === 0 ? (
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
}
