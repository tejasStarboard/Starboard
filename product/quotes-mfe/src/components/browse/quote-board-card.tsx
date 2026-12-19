import { Link } from "@tanstack/react-router"
import { Badge } from "@workspace/ui/components/badge"
import { Card, CardContent } from "@workspace/ui/components/card"
import {
  QUOTE_STATUS_LABELS,
  type QuoteStatus,
} from "@workspace/quotes"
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
  columns: readonly QuoteStatus[]
  dragging?: boolean
  onOpen: (quoteId: string) => void
  onStatusChange: (quoteId: string, status: QuoteStatus) => Promise<void>
  onMoved?: (message: string) => void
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

function neighborStatus(
  columns: readonly QuoteStatus[],
  status: string,
  delta: number
): QuoteStatus | null {
  const index = columns.indexOf(status as QuoteStatus)
  if (index < 0) return null
  return columns[index + delta] ?? null
}

export function QuoteBoardCard({
  item,
  owners,
  columns,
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
  onMoved,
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
          data-quote-card={item.id}
          aria-grabbed={dragging}
          aria-keyshortcuts="ArrowLeft ArrowRight"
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
              return
            }
            if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return
            if (event.target !== event.currentTarget) return
            event.preventDefault()
            const next = neighborStatus(
              columns,
              item.status,
              event.key === "ArrowLeft" ? -1 : 1
            )
            if (!next) return
            void onStatusChange(item.id, next).then(() => {
              onMoved?.(
                `${item.shortId} moved to ${QUOTE_STATUS_LABELS[next]}`
              )
              requestAnimationFrame(() => {
                document
                  .querySelector<HTMLElement>(`[data-quote-card="${item.id}"]`)
                  ?.focus()
              })
            })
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
            <span className="font-mono text-xs text-muted-foreground">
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

        <Link
          to="/$quoteId"
          params={{ quoteId: item.id }}
          data-no-dnd
          className="line-clamp-2 text-sm font-medium leading-snug hover:underline focus-visible:underline focus-visible:outline-none"
          onClick={(event) => {
            stopCardNav(event)
            if (suppressClickRef.current) {
              event.preventDefault()
            }
          }}
          onKeyDown={stopCardNav}
        >
          {quoteIssueTitle(item)}
        </Link>

        <div className="flex flex-wrap items-center gap-1.5">
          {mode ? (
            <Badge variant="outline" className="text-xs">
              {mode}
            </Badge>
          ) : null}
          {companyType ? (
            <Badge variant="secondary" className="text-xs">
              {companyType}
            </Badge>
          ) : null}
          {date ? (
            <span className="ml-auto text-xs text-muted-foreground tabular-nums">
              {date}
            </span>
          ) : null}
        </div>
      </CardContent>
    </QuoteItemContextMenu>
  )
}
