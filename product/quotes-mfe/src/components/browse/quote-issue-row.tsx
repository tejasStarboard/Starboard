import { Link } from "@tanstack/react-router"
import { Badge } from "@workspace/ui/components/badge"
import { cn } from "@workspace/ui/lib/utils"
import type { QuoteStatus } from "@workspace/quotes"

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

type QuoteIssueRowProps = {
  item: QuoteListItem
  owners: QuoteOwnerOption[]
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

function stopRowNav(event: React.SyntheticEvent) {
  event.stopPropagation()
}

export function QuoteIssueRow({
  item,
  owners,
  onOpen,
  onStatusChange,
  onOwnerChange,
  onSend,
  onMarkOutcome,
  onRevise,
  onCreateBooking,
}: QuoteIssueRowProps) {
  const mode = modeLabel(item.primaryServiceType)
  const companyType = companyTypeLabel(item.customerCompanyType)
  const date = formatShortDate(item.validTo) || formatShortDate(item.createdAt)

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
        <div
          role="button"
          tabIndex={0}
          className={cn(
            "group flex w-full items-center gap-2 border-b px-3 py-1.5 text-left transition-colors",
            "hover:bg-muted/40 focus-visible:bg-muted/40 focus-visible:outline-none"
          )}
          onClick={() => onOpen(item.id)}
          onKeyDown={(event) => {
            if (event.key === "Enter" || event.key === " ") {
              event.preventDefault()
              onOpen(item.id)
            }
          }}
        />
      }
    >
      <div className="shrink-0" onClick={stopRowNav} onKeyDown={stopRowNav}>
        <QuoteStatusSelect
          status={item.status}
          onStatusChange={(status) => onStatusChange(item.id, status)}
        />
      </div>

      <span className="w-14 shrink-0 font-mono text-xs text-muted-foreground">
        {item.shortId}
      </span>

      <div className="flex min-w-0 flex-1 items-center gap-2">
        <Link
          to="/$quoteId"
          params={{ quoteId: item.id }}
          className="truncate text-sm font-medium hover:underline focus-visible:underline focus-visible:outline-none"
          onClick={stopRowNav}
          onKeyDown={stopRowNav}
        >
          {quoteIssueTitle(item)}
        </Link>
        {mode ? (
          <Badge variant="outline" className="hidden shrink-0 sm:inline-flex">
            {mode}
          </Badge>
        ) : null}
        {companyType ? (
          <Badge
            variant="secondary"
            className="hidden shrink-0 md:inline-flex"
          >
            {companyType}
          </Badge>
        ) : null}
      </div>

      <div className="shrink-0" onClick={stopRowNav} onKeyDown={stopRowNav}>
        <QuoteOwnerSelect
          ownerUserId={item.ownerUserId}
          ownerName={item.ownerName}
          owners={owners}
          onOwnerChange={(ownerUserId) => onOwnerChange(item.id, ownerUserId)}
        />
      </div>

      <span className="w-14 shrink-0 text-right text-xs text-muted-foreground tabular-nums">
        {date || "—"}
      </span>
    </QuoteItemContextMenu>
  )
}
