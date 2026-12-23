import { ArrowLeftIcon } from "@phosphor-icons/react"
import { useQuery } from "@tanstack/react-query"
import { Link, useNavigate } from "@tanstack/react-router"
import { quoteStatusCapabilities } from "@workspace/quotes"
import { toast, useQueryErrorToast } from "@workspace/shell-kit"
import { Button } from "@workspace/ui/components/button"
import {
  ItemContent,
  ItemDescription,
  ItemTitle,
} from "@workspace/ui/components/item"
import { Skeleton } from "@workspace/ui/components/skeleton"
import { useState } from "react"

import {
  CURRENT_VERSION_ID,
  QuoteHistorySection,
} from "@/components/detail/quote-history-section"
import { QuoteHistoryPreview } from "@/components/detail/quote-history-preview"
import { QuotesTopBar } from "@/components/detail/quotes-topbar"
import { useQuoteDetailMutations } from "@/hooks/use-quote-detail-mutations"
import { quoteKeys } from "@/lib/quote-query-keys"
import {
  getQuote,
  getQuoteHistoryAt,
  getQuoteMeta,
  listQuoteHistory,
} from "@/lib/quotes-detail-api"
import type { QuoteOwnerOption } from "@/lib/quotes-api"

export function QuoteHistoryPage({ quoteId }: { quoteId: string }) {
  const navigate = useNavigate()
  const mutations = useQuoteDetailMutations(quoteId)
  const [selectedId, setSelectedId] = useState(CURRENT_VERSION_ID)

  const detailQuery = useQuery({
    queryKey: quoteKeys.detail(quoteId),
    queryFn: () => getQuote(quoteId),
  })
  const historyQuery = useQuery({
    queryKey: quoteKeys.history(quoteId),
    queryFn: () => listQuoteHistory(quoteId),
  })
  const metaQuery = useQuery({
    queryKey: quoteKeys.meta(),
    queryFn: () => getQuoteMeta(),
  })
  const previewQuery = useQuery({
    queryKey: quoteKeys.historyAt(quoteId, selectedId),
    queryFn: () => getQuoteHistoryAt(quoteId, selectedId),
    enabled: selectedId !== CURRENT_VERSION_ID,
  })

  useQueryErrorToast(detailQuery.error)
  useQueryErrorToast(historyQuery.error)
  useQueryErrorToast(metaQuery.error)
  useQueryErrorToast(previewQuery.error)

  const detail = detailQuery.data
  const history = historyQuery.data ?? []
  const owners: QuoteOwnerOption[] = metaQuery.data?.owners ?? []
  const preview = selectedId === CURRENT_VERSION_ID ? detail : previewQuery.data
  const selected = history.find((item) => item.id === selectedId)
  const canReplace = detail
    ? quoteStatusCapabilities(detail.quote.status).editable
    : false

  if (!detail) {
    return (
      <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
        <QuotesTopBar current={{ label: "History", className: "font-mono" }} />
        <div className="flex min-h-0 flex-1 gap-4 p-4 md:p-6">
          <Skeleton className="h-full flex-1" />
          <Skeleton className="hidden h-full w-80 lg:block" />
        </div>
      </div>
    )
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
      <QuotesTopBar
        current={{
          label: `${detail.quote.shortId} history`,
          className: "font-mono",
        }}
      />
      <div className="flex min-h-0 flex-1 flex-col overflow-hidden lg:flex-row">
        <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
          <div className="flex shrink-0 items-center gap-3 border-b px-4 py-3">
            <Button
              type="button"
              size="icon-sm"
              variant="ghost"
              aria-label="Back to quote"
              render={<Link to="/$quoteId" params={{ quoteId }} />}
            >
              <ArrowLeftIcon className="size-4" />
            </Button>
            <ItemContent className="min-w-0">
              <ItemTitle className="text-sm">
                {selected
                  ? new Intl.DateTimeFormat(undefined, {
                      month: "long",
                      day: "numeric",
                      hour: "numeric",
                      minute: "2-digit",
                    }).format(new Date(selected.createdAt))
                  : "Current version"}
              </ItemTitle>
              <ItemDescription className="truncate">
                {selected
                  ? "Preview of this version"
                  : "Preview of the live quote"}
              </ItemDescription>
            </ItemContent>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto p-4 md:p-6">
            {preview ? (
              <QuoteHistoryPreview detail={preview} />
            ) : (
              <div className="flex flex-col gap-3">
                <Skeleton className="h-8 w-40" />
                <Skeleton className="h-32 w-full" />
                <Skeleton className="h-40 w-full" />
              </div>
            )}
          </div>
        </div>
        <aside className="flex h-[42vh] min-h-0 w-full shrink-0 flex-col border-t lg:h-auto lg:w-80 lg:border-t-0 lg:border-l">
          <QuoteHistorySection
            items={history}
            owners={owners}
            selectedId={selectedId}
            canReplace={canReplace}
            restorePending={mutations.restore.isPending}
            onSelect={setSelectedId}
            onRestore={async (historyId, mode) => {
              try {
                const next = await mutations.restore.mutateAsync({
                  historyId,
                  mode,
                })
                if (mode === "copy") {
                  toast.success(`Restored as ${next.quote.shortId}`)
                  void navigate({
                    to: "/$quoteId",
                    params: { quoteId: next.quote.id },
                  })
                  return
                }
                mutations.writeDetail(next)
                await mutations.refreshTimeline()
                setSelectedId(CURRENT_VERSION_ID)
                toast.success("Quote restored")
              } catch {
                /* toast handled in mutation */
              }
            }}
          />
        </aside>
      </div>
    </div>
  )
}
