import { QUOTE_STATUS_LABELS, type QuoteStatus } from "@workspace/quotes"
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@workspace/ui/components/collapsible"
import { CaretDownIcon } from "@phosphor-icons/react"
import { useMemo, useState } from "react"

import { QuoteIssueRow } from "@/components/browse/quote-issue-row"
import type { QuoteOwnerOption } from "@/components/shared/quote-owner-select"
import { isKnownStatus, visibleQuoteStatuses } from "@/lib/quote-display"
import type { QuoteListItem } from "@/lib/quotes-api"
import { Skeleton } from "@workspace/ui/components/skeleton"

type QuoteIssueListProps = {
  items: QuoteListItem[]
  statusCounts: Record<string, number>
  owners: QuoteOwnerOption[]
  visibleStatuses?: readonly string[]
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

function groupOrder(
  items: QuoteListItem[],
  visible: readonly QuoteStatus[]
): QuoteStatus[] {
  const present = new Set(
    items.map((item) => item.status).filter(isKnownStatus)
  )
  return visible.filter((status) => present.has(status))
}

export function QuoteIssueList({
  items,
  statusCounts,
  owners,
  visibleStatuses,
  loading = false,
  emptyMessage,
  onOpen,
  onStatusChange,
  onOwnerChange,
  onSend,
  onMarkOutcome,
  onRevise,
  onCreateBooking,
}: QuoteIssueListProps) {
  const groups = useMemo(() => {
    const visible = visibleQuoteStatuses(visibleStatuses ?? [])
    const visibleSet = new Set(visible)
    const byStatus = new Map<QuoteStatus, QuoteListItem[]>()
    for (const status of groupOrder(items, visible)) {
      byStatus.set(status, [])
    }
    for (const item of items) {
      if (!isKnownStatus(item.status) || !visibleSet.has(item.status)) continue
      const bucket = byStatus.get(item.status) ?? []
      bucket.push(item)
      byStatus.set(item.status, bucket)
    }
    return visible
      .filter((status) => (byStatus.get(status)?.length ?? 0) > 0)
      .map((status) => ({
        status,
        items: byStatus.get(status) ?? [],
        count: statusCounts[status] ?? byStatus.get(status)?.length ?? 0,
      }))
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
              <span>{QUOTE_STATUS_LABELS[group.status]}</span>
              <span className="text-muted-foreground tabular-nums">
                {group.items.length}
                {group.count > group.items.length ? ` / ${group.count}` : ""}
              </span>
            </CollapsibleTrigger>
            <CollapsibleContent>
              {group.items.map((item) => (
                <QuoteIssueRow
                  key={item.id}
                  item={item}
                  owners={owners}
                  onOpen={onOpen}
                  onStatusChange={onStatusChange}
                  onOwnerChange={onOwnerChange}
                  onSend={onSend}
                  onMarkOutcome={onMarkOutcome}
                  onRevise={onRevise}
                  onCreateBooking={onCreateBooking}
                />
              ))}
            </CollapsibleContent>
          </Collapsible>
        )
      })}
    </div>
  )
}
