import { formatQuoteEventType } from "@workspace/quotes"
import { Button } from "@workspace/ui/components/button"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@workspace/ui/components/empty"
import {
  Item,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemMedia,
  ItemTitle,
} from "@workspace/ui/components/item"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@workspace/ui/components/alert-dialog"
import { useMemo, useState } from "react"

import { QuoteOwnerAvatar } from "@/components/shared/quote-owner-avatar"
import type { QuoteOwnerOption } from "@/components/shared/quote-owner-select"
import { useQuoteOwnersById } from "@/hooks/use-quote-owners-by-id"
import type { QuoteHistoryItem } from "@/lib/quotes-api"

const historyDateTime = new Intl.DateTimeFormat(undefined, {
  month: "long",
  day: "numeric",
  hour: "numeric",
  minute: "2-digit",
})

const historyMonth = new Intl.DateTimeFormat(undefined, {
  month: "long",
})

function formatHistoryStamp(value: string): string {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return historyDateTime.format(date)
}

function monthLabel(value: string): string {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return "Earlier"
  return historyMonth.format(date)
}

function resolveActor(
  actorUserId: string | null,
  ownersById: Map<string, QuoteOwnerOption>
): string {
  if (!actorUserId) return "System"
  return ownersById.get(actorUserId)?.name.trim() || actorUserId
}

export const CURRENT_VERSION_ID = "current"

export function QuoteHistorySection({
  items,
  owners,
  selectedId,
  canReplace,
  restorePending,
  onSelect,
  onRestore,
}: {
  items: QuoteHistoryItem[]
  owners: QuoteOwnerOption[]
  selectedId: string
  canReplace: boolean
  restorePending: boolean
  onSelect: (historyId: string) => void
  onRestore: (historyId: string, mode: "copy" | "replace") => void
}) {
  const ownersById = useQuoteOwnersById(owners)
  const [replaceId, setReplaceId] = useState<string | null>(null)
  const groups = useMemo(() => {
    const next: Array<{ month: string; items: QuoteHistoryItem[] }> = []
    for (const item of items) {
      const month = monthLabel(item.createdAt)
      const last = next[next.length - 1]
      if (last?.month === month) last.items.push(item)
      else next.push({ month, items: [item] })
    }
    return next
  }, [items])

  const selected = items.find((item) => item.id === selectedId)

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="shrink-0 border-b px-4 py-3">
        <h2 className="font-mono text-sm font-medium">Version history</h2>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto px-3 py-3">
        <ItemGroup className="mb-3 gap-0">
          <Item
            variant={selectedId === CURRENT_VERSION_ID ? "muted" : "outline"}
            className="cursor-pointer"
            render={<button type="button" />}
            onClick={() => onSelect(CURRENT_VERSION_ID)}
          >
            <ItemContent>
              <ItemTitle className="text-sm">Current version</ItemTitle>
              <ItemDescription>Live quote</ItemDescription>
            </ItemContent>
          </Item>
        </ItemGroup>

        {items.length === 0 ? (
          <Empty className="border-0 p-2">
            <EmptyHeader>
              <EmptyTitle>No earlier versions yet</EmptyTitle>
              <EmptyDescription>
                Saved snapshots appear here after the quote changes.
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : (
          groups.map((group) => (
            <section key={group.month} className="mb-4">
              <h3 className="px-1 pb-2 text-xs font-medium text-muted-foreground">
                {group.month}
              </h3>
              <ItemGroup className="gap-1">
                {group.items.map((item) => {
                  const actor = resolveActor(item.actorUserId, ownersById)
                  const selectedItem = item.id === selectedId
                  return (
                    <Item
                      key={item.id}
                      variant={selectedItem ? "muted" : "outline"}
                      className="cursor-pointer items-start"
                      render={<button type="button" />}
                      onClick={() => onSelect(item.id)}
                    >
                      <ItemMedia>
                        <QuoteOwnerAvatar
                          name={actor}
                          size="sm"
                          className="mt-0.5 size-5 shrink-0 text-[10px]"
                        />
                      </ItemMedia>
                      <ItemContent>
                        <ItemTitle className="text-sm">
                          {formatHistoryStamp(item.createdAt)}
                        </ItemTitle>
                        <ItemDescription>
                          {formatQuoteEventType(item.type)}
                        </ItemDescription>
                        <ItemDescription>{actor}</ItemDescription>
                      </ItemContent>
                    </Item>
                  )
                })}
              </ItemGroup>
            </section>
          ))
        )}
      </div>

      {selected?.canRestore ? (
        <div className="flex shrink-0 flex-col gap-2 border-t p-3">
          <Button
            type="button"
            size="sm"
            disabled={restorePending}
            onClick={() => onRestore(selected.id, "copy")}
          >
            Restore as copy
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={restorePending || !canReplace}
            onClick={() => setReplaceId(selected.id)}
          >
            Restore this version
          </Button>
        </div>
      ) : null}

      <AlertDialog
        open={replaceId != null}
        onOpenChange={(open) => {
          if (!open) setReplaceId(null)
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Restore this version?</AlertDialogTitle>
            <AlertDialogDescription>
              This overwrites the current quote with the selected history
              snapshot. Unsaved edits are discarded. A new history entry is
              recorded so you can undo this restore later.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={restorePending || replaceId == null}
              onClick={() => {
                if (!replaceId) return
                const historyId = replaceId
                setReplaceId(null)
                onRestore(historyId, "replace")
              }}
            >
              Restore this version
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
