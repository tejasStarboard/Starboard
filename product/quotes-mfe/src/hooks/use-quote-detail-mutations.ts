import { useMutation, useQueryClient } from "@tanstack/react-query"
import { formatQuoteStatusLabel, type QuoteStatus } from "@workspace/quotes"
import { toast } from "@workspace/shell-kit"

import { quoteKeys } from "@/lib/quote-query-keys"
import {
  restoreQuoteHistory,
  saveQuote,
} from "@/lib/quotes-detail-api"
import {
  updateQuoteOwner,
  updateQuoteStatus,
} from "@/lib/quotes-list-api"
import type { QuoteDetail } from "@/lib/quotes-api.types"

export function useQuoteDetailMutations(quoteId: string) {
  const queryClient = useQueryClient()

  const writeDetail = (next: QuoteDetail) => {
    queryClient.setQueryData(quoteKeys.detail(quoteId), next)
  }

  const refreshTimeline = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: quoteKeys.events(quoteId) }),
      queryClient.invalidateQueries({ queryKey: quoteKeys.history(quoteId) }),
      queryClient.invalidateQueries({ queryKey: quoteKeys.bookings(quoteId) }),
      queryClient.invalidateQueries({ queryKey: quoteKeys.meta() }),
      queryClient.invalidateQueries({ queryKey: quoteKeys.all }),
    ])
  }

  const save = useMutation({
    mutationFn: (body: Record<string, unknown>) => saveQuote(quoteId, body),
    onSuccess: async (next) => {
      writeDetail(next)
      await refreshTimeline()
      toast.success("Quote saved")
    },
    onError: (err: Error) =>
      toast.error(err.message || "Could not save quote"),
  })

  const status = useMutation({
    mutationFn: (next: QuoteStatus) => updateQuoteStatus(quoteId, next),
    onMutate: async (next) => {
      await queryClient.cancelQueries({ queryKey: quoteKeys.detail(quoteId) })
      const previous = queryClient.getQueryData<QuoteDetail>(
        quoteKeys.detail(quoteId)
      )
      if (previous) {
        writeDetail({
          ...previous,
          quote: { ...previous.quote, status: next },
        })
      }
      return { previous }
    },
    onError: (err, _next, ctx) => {
      if (ctx?.previous) writeDetail(ctx.previous)
      toast.error(err instanceof Error ? err.message : "Failed to update status")
    },
    onSuccess: async (next, statusValue) => {
      writeDetail(next)
      await refreshTimeline()
      toast.success(`Marked ${formatQuoteStatusLabel(statusValue)}`)
    },
  })

  const owner = useMutation({
    mutationFn: (ownerUserId: string | null) =>
      updateQuoteOwner(quoteId, ownerUserId),
    onSuccess: async (next, ownerUserId) => {
      writeDetail(next)
      await refreshTimeline()
      toast.success(
        ownerUserId == null
          ? "Owner cleared"
          : `Assigned to ${next.quote.ownerUserId ?? "owner"}`
      )
    },
    onError: (err: Error) =>
      toast.error(err.message || "Failed to update owner"),
  })

  const restore = useMutation({
    mutationFn: ({
      historyId,
      mode,
    }: {
      historyId: string
      mode: "copy" | "replace"
    }) => restoreQuoteHistory(quoteId, historyId, mode),
    onError: (err: Error) =>
      toast.error(err.message || "Could not restore quote"),
  })

  return { save, status, owner, restore, writeDetail, refreshTimeline }
}
