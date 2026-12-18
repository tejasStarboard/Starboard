import {
  ArrowSquareOutIcon,
  CheckIcon,
  CircleDashedIcon,
  CopyIcon,
  FlagIcon,
  LinkIcon,
  PaperPlaneTiltIcon,
  PathIcon,
  ReceiptIcon,
  UserIcon,
} from "@phosphor-icons/react"
import {
  formatQuoteStatusLabel,
  QUOTE_STATUS_LABELS,
  QUOTE_STATUSES,
  quoteStatusCapabilities,
  type QuoteStatus,
} from "@workspace/quotes"
import { toast } from "@workspace/shell-kit"
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuSub,
  ContextMenuSubContent,
  ContextMenuSubTrigger,
  ContextMenuTrigger,
} from "@workspace/ui/components/context-menu"
import type { ReactElement } from "react"

import type { QuoteOwnerOption } from "@/components/shared/quote-owner-select"
import { QuoteOwnerAvatar } from "@/components/shared/quote-owner-avatar"
import { QuoteStatusIcon } from "@/components/shared/quote-status-icon"
import type { QuoteListItem } from "@/lib/quotes-api"

export type QuoteItemContextMenuProps = {
  item: QuoteListItem
  owners: QuoteOwnerOption[]
  /** Merges props into this element (row/card root). */
  trigger: ReactElement
  children: React.ReactNode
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

function quotePath(quoteId: string): string {
  return `/quotes/${quoteId}`
}

async function copyText(label: string, value: string) {
  try {
    await navigator.clipboard.writeText(value)
    toast.success(`${label} copied`)
  } catch {
    toast.error(`Failed to copy ${label.toLowerCase()}`)
  }
}

export function QuoteItemContextMenu({
  item,
  owners,
  trigger,
  children,
  onOpen,
  onStatusChange,
  onOwnerChange,
  onSend,
  onMarkOutcome,
  onRevise,
  onCreateBooking,
}: QuoteItemContextMenuProps) {
  const caps = quoteStatusCapabilities(item.status)
  const sendable = caps.sendable
  const outcomeReady = caps.canSetOutcome
  const revisable = caps.revisable
  const bookable = caps.canCreateBooking

  return (
    <ContextMenu>
      <ContextMenuTrigger render={trigger}>{children}</ContextMenuTrigger>
      <ContextMenuContent className="min-w-56 rounded-md p-1">
        <ContextMenuSub>
          <ContextMenuSubTrigger>
            <QuoteStatusIcon status={item.status} />
            Status
          </ContextMenuSubTrigger>
          <ContextMenuSubContent className="min-w-48 rounded-md p-1">
            {QUOTE_STATUSES.map((status) => (
              <ContextMenuItem
                key={status}
                onClick={() => {
                  void onStatusChange(item.id, status)
                }}
              >
                <QuoteStatusIcon status={status} />
                <span className="flex-1">{QUOTE_STATUS_LABELS[status]}</span>
                {status === item.status ? (
                  <CheckIcon className="text-muted-foreground" />
                ) : null}
              </ContextMenuItem>
            ))}
          </ContextMenuSubContent>
        </ContextMenuSub>

        <ContextMenuSub>
          <ContextMenuSubTrigger>
            <UserIcon />
            Assignee
          </ContextMenuSubTrigger>
          <ContextMenuSubContent className="min-w-52 rounded-md p-1">
            <ContextMenuItem
              onClick={() => {
                void onOwnerChange(item.id, null)
              }}
            >
              <CircleDashedIcon className="text-muted-foreground" />
              <span className="flex-1">No owner</span>
              {item.ownerUserId == null ? (
                <CheckIcon className="text-muted-foreground" />
              ) : null}
            </ContextMenuItem>
            {owners.map((owner) => {
              const name = owner.name.trim() || owner.id
              return (
                <ContextMenuItem
                  key={owner.id}
                  onClick={() => {
                    void onOwnerChange(item.id, owner.id)
                  }}
                >
                  <QuoteOwnerAvatar name={name} className="size-4" />
                  <span className="flex-1 truncate">{name}</span>
                  {item.ownerUserId === owner.id ? (
                    <CheckIcon className="text-muted-foreground" />
                  ) : null}
                </ContextMenuItem>
              )
            })}
          </ContextMenuSubContent>
        </ContextMenuSub>

        {sendable || outcomeReady || revisable || bookable ? (
          <ContextMenuSeparator />
        ) : null}

        {sendable && onSend ? (
          <ContextMenuItem
            onClick={() => {
              void onSend(item.id)
            }}
          >
            <PaperPlaneTiltIcon />
            Send
          </ContextMenuItem>
        ) : null}

        {outcomeReady && onMarkOutcome ? (
          <ContextMenuSub>
            <ContextMenuSubTrigger>
              <FlagIcon />
              Mark as
            </ContextMenuSubTrigger>
            <ContextMenuSubContent className="min-w-40 rounded-md p-1">
              {(["won", "loss", "expired"] as const).map((status) => (
                <ContextMenuItem
                  key={status}
                  onClick={() => {
                    void onMarkOutcome(item.id, status)
                  }}
                >
                  <QuoteStatusIcon status={status} />
                  {formatQuoteStatusLabel(status)}
                </ContextMenuItem>
              ))}
            </ContextMenuSubContent>
          </ContextMenuSub>
        ) : null}

        {revisable && onRevise ? (
          <ContextMenuItem
            onClick={() => {
              void onRevise(item.id)
            }}
          >
            <PathIcon />
            Revise
          </ContextMenuItem>
        ) : null}

        {bookable && onCreateBooking ? (
          <ContextMenuItem
            onClick={() => {
              void onCreateBooking(item.id)
            }}
          >
            <ReceiptIcon />
            Create booking
          </ContextMenuItem>
        ) : null}

        <ContextMenuSeparator />

        <ContextMenuItem onClick={() => onOpen(item.id)}>
          <ArrowSquareOutIcon />
          Open
        </ContextMenuItem>
        <ContextMenuItem
          onClick={() => {
            window.open(quotePath(item.id), "_blank", "noopener,noreferrer")
          }}
        >
          <ArrowSquareOutIcon />
          Open in new tab
        </ContextMenuItem>

        <ContextMenuSeparator />

        <ContextMenuItem
          onClick={() => {
            void copyText("ID", item.shortId)
          }}
        >
          <CopyIcon />
          Copy ID
        </ContextMenuItem>
        <ContextMenuItem
          onClick={() => {
            const url = `${window.location.origin}${quotePath(item.id)}`
            void copyText("Link", url)
          }}
        >
          <LinkIcon />
          Copy link
        </ContextMenuItem>
      </ContextMenuContent>
    </ContextMenu>
  )
}
