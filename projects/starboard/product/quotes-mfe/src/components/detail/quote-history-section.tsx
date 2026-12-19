import { formatQuoteEventType } from "@workspace/quotes"
import { Button } from "@workspace/ui/components/button"
import { cn } from "@workspace/ui/lib/utils"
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
        <button
          type="button"
          onClick={() => onSelect(CURRENT_VERSION_ID)}
          className={cn(
            "mb-3 w-full border px-3 py-2.5 text-left",
            selectedId === CURRENT_VERSION_ID
              ? "border-foreground bg-muted"
              : "border-transparent hover:bg-muted/60"
          )}
        >
          <p className="text-sm font-medium">Current version</p>
          <p className="text-xs text-muted-foreground">Live quote</p>
        </button>

        {items.length === 0 ? (
          <p className="px-1 text-sm text-muted-foreground">
            No earlier versions yet.
          </p>
        ) : (
          groups.map((group) => (
            <section key={group.month} className="mb-4">
              <h3 className="px-1 pb-2 text-xs font-medium text-muted-foreground">
                {group.month}
              </h3>
              <ul className="flex flex-col gap-1">
                {group.items.map((item) => {
                  const actor = resolveActor(item.actorUserId, ownersById)
                  const selectedItem = item.id === selectedId
                  return (
                    <li key={item.id}>
                      <button
                        type="button"
                        onClick={() => onSelect(item.id)}
                        className={cn(
                          "flex w-full items-start gap-2 border px-3 py-2.5 text-left",
                          selectedItem
                            ? "border-foreground bg-muted"
                            : "border-transparent hover:bg-muted/60"
                        )}
                      >
                        <QuoteOwnerAvatar
                          name={actor}
                          size="sm"
                          className="mt-0.5 size-5 shrink-0 text-[10px]"
                        />
                        <span className="min-w-0">
                          <span className="block text-sm font-medium">
                            {formatHistoryStamp(item.createdAt)}
                          </span>
                          <span className="block truncate text-xs text-muted-foreground">
                            {formatQuoteEventType(item.type)} · {actor}
                          </span>
                        </span>
                      </button>
                    </li>
                  )
                })}
              </ul>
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
