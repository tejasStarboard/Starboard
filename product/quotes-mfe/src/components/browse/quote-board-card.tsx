import { Badge } from "@workspace/ui/components/badge"
import { Card, CardContent } from "@workspace/ui/components/card"
import type { QuoteStatus } from "@workspace/quotes"
import { useRef } from "react"

import { QuoteItemContextMenu } from "@/components/browse/quote-item-context-menu"
import {
  QuoteOwnerSelect,
  type QuoteOwnerOption,
} from "@/components/shared/quote-owner-select"
import { QuoteStatusSelect } from "@/components/shared/quote-status-select"
import {
  companyTypeLabel,
  formatShortDate,
  modeLabel,
  quoteIssueTitle,
} from "@/lib/quote-display"
import type { QuoteListItem } from "@/lib/quotes-api"

export const QUOTE_DND_MIME = "application/x-quote-id"

type QuoteBoardCardProps = {
  item: QuoteListItem
  owners: QuoteOwnerOption[]
  dragging?: boolean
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
  onDragStartCard: (quoteId: string, status: string) => void
  onDragEndCard: () => void
}

function stopCardNav(event: React.SyntheticEvent) {
  event.stopPropagation()
}

export function QuoteBoardCard({
  item,
  owners,
  dragging = false,
  onOpen,
  onStatusChange,
  onOwnerChange,
  onSend,
  onMarkOutcome,
  onRevise,
  onCreateBooking,
  onDragStartCard,
  onDragEndCard,
}: QuoteBoardCardProps) {
  const suppressClickRef = useRef(false)
  const mode = modeLabel(item.primaryServiceType)
  const companyType = companyTypeLabel(item.customerCompanyType)
  const date =
    formatShortDate(item.createdAt) || formatShortDate(item.validTo)

  return (
    <QuoteItemContextMenu
      item={item}
      owners={owners}
      onOpen={onOpen}
      onStatusChange={onStatusChange}
      onOwnerChange={onOwnerChange}
      onSend={onSend}
      onMarkOutcome={onMarkOutcome}
      onRevise={onRevise}
      onCreateBooking={onCreateBooking}
      trigger={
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
            event.dataTransfer.setData(QUOTE_DND_MIME, item.id)
            event.dataTransfer.setData("text/plain", item.id)
            event.dataTransfer.effectAllowed = "move"
            suppressClickRef.current = true
            onDragStartCard(item.id, item.status)
          }}
          onDragEnd={() => {
            onDragEndCard()
            window.setTimeout(() => {
              suppressClickRef.current = false
            }, 0)
          }}
          onClick={() => {
            if (suppressClickRef.current) return
            onOpen(item.id)
          }}
          onKeyDown={(event) => {
            if (event.key === "Enter" || event.key === " ") {
              event.preventDefault()
              onOpen(item.id)
            }
          }}
        />
      }
    >
      <CardContent className="flex flex-col gap-2">
        <div className="flex items-start justify-between gap-2">
          <div className="flex min-w-0 items-center gap-1.5">
            <div data-no-dnd onClick={stopCardNav} onKeyDown={stopCardNav}>
              <QuoteStatusSelect
                status={item.status}
                onStatusChange={(status) => onStatusChange(item.id, status)}
              />
            </div>
            <span className="font-mono text-[11px] text-muted-foreground">
              {item.shortId}
            </span>
          </div>
          <div data-no-dnd onClick={stopCardNav} onKeyDown={stopCardNav}>
            <QuoteOwnerSelect
              ownerUserId={item.ownerUserId}
              ownerName={item.ownerName}
              owners={owners}
              onOwnerChange={(ownerUserId) =>
                onOwnerChange(item.id, ownerUserId)
              }
            />
          </div>
        </div>

        <p className="line-clamp-2 text-sm font-medium leading-snug">
          {quoteIssueTitle(item)}
        </p>

        <div className="flex flex-wrap items-center gap-1.5">
          {mode ? (
            <Badge variant="outline" className="text-[11px]">
              {mode}
            </Badge>
          ) : null}
          {companyType ? (
            <Badge variant="secondary" className="text-[11px]">
              {companyType}
            </Badge>
          ) : null}
          {date ? (
            <span className="ml-auto text-[11px] text-muted-foreground tabular-nums">
              {date}
            </span>
          ) : null}
        </div>
      </CardContent>
    </QuoteItemContextMenu>
  )
}
