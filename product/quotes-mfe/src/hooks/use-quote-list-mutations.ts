import { useMutation, useQueryClient } from "@tanstack/react-query"
import { formatQuoteStatusLabel, type QuoteStatus } from "@workspace/quotes"
import { toast } from "@workspace/shell-kit"

import { quoteKeys } from "@/lib/quote-query-keys"
import {
  createBookingRequest,
  reviseQuote,
  sendQuote,
  setQuoteOutcome,
} from "@/lib/quotes-detail-api"
import {
  createQuote,
  updateQuoteOwner,
  updateQuoteStatus,
} from "@/lib/quotes-list-api"
import type {
  QuoteListFilters,
  QuoteListResponse,
  QuoteOwnerOption,
} from "@/lib/quotes-api.types"

function bumpStatusCounts(
  counts: Record<string, number>,
  previous: string | undefined,
  next: string
) {
  if (!previous || previous === next) return counts
  return {
    ...counts,
    [previous]: Math.max(0, (counts[previous] ?? 0) - 1),
    [next]: (counts[next] ?? 0) + 1,
  }
}

export function useQuoteListMutations(
  filters: QuoteListFilters,
  owners: QuoteOwnerOption[]
) {
  const queryClient = useQueryClient()
  const listKey = quoteKeys.list(filters)

  const patchList = (
    updater: (current: QuoteListResponse) => QuoteListResponse
  ) => {
    queryClient.setQueryData<QuoteListResponse>(listKey, (current) =>
      current ? updater(current) : current
    )
  }

  const invalidate = () =>
    queryClient.invalidateQueries({ queryKey: quoteKeys.all })

  const create = useMutation({
    mutationFn: () => createQuote(),
    onError: (err: Error) => toast.error(err.message),
    onSettled: () => void invalidate(),
  })

  const status = useMutation({
    mutationFn: ({
      quoteId,
      status: next,
    }: {
      quoteId: string
      status: QuoteStatus
    }) => updateQuoteStatus(quoteId, next),
    onMutate: async ({ quoteId, status: next }) => {
      await queryClient.cancelQueries({ queryKey: listKey })
      const previous = queryClient.getQueryData<QuoteListResponse>(listKey)
      patchList((current) => {
        const prevStatus = current.items.find((item) => item.id === quoteId)
          ?.status
        return {
          ...current,
          items: current.items.map((item) =>
            item.id === quoteId ? { ...item, status: next } : item
          ),
          statusCounts: bumpStatusCounts(
            current.statusCounts,
            prevStatus,
            next
          ),
        }
      })
      return { previous }
    },
    onError: (err, _vars, ctx) => {
      if (ctx?.previous) queryClient.setQueryData(listKey, ctx.previous)
      toast.error(err instanceof Error ? err.message : "Failed to update status")
    },
    onSuccess: (_data, vars) => {
      toast.success(`Marked ${formatQuoteStatusLabel(vars.status)}`)
    },
    onSettled: () => void invalidate(),
  })

  const owner = useMutation({
    mutationFn: ({
      quoteId,
      ownerUserId,
    }: {
      quoteId: string
      ownerUserId: string | null
    }) => updateQuoteOwner(quoteId, ownerUserId),
    onMutate: async ({ quoteId, ownerUserId }) => {
      await queryClient.cancelQueries({ queryKey: listKey })
      const previous = queryClient.getQueryData<QuoteListResponse>(listKey)
      const nextName =
        ownerUserId == null
          ? null
          : (owners.find((item) => item.id === ownerUserId)?.name.trim() ??
            ownerUserId)
      patchList((current) => ({
        ...current,
        items: current.items.map((item) =>
          item.id === quoteId
            ? { ...item, ownerUserId, ownerName: nextName }
            : item
        ),
      }))
      return { previous, nextName, ownerUserId }
    },
    onError: (err, _vars, ctx) => {
      if (ctx?.previous) queryClient.setQueryData(listKey, ctx.previous)
      toast.error(err instanceof Error ? err.message : "Failed to update owner")
    },
    onSuccess: (_data, vars, ctx) => {
      toast.success(
        vars.ownerUserId == null
          ? "Owner cleared"
          : `Assigned to ${ctx?.nextName ?? "owner"}`
      )
    },
    onSettled: () => void invalidate(),
  })

  const send = useMutation({
    mutationFn: (quoteId: string) => sendQuote(quoteId),
    onError: (err: Error) =>
      toast.error(err.message || "Failed to send quote"),
    onSuccess: () => toast.success("Quote sent"),
    onSettled: () => void invalidate(),
  })

  const outcome = useMutation({
    mutationFn: ({
      quoteId,
      status: next,
    }: {
      quoteId: string
      status: "won" | "loss" | "expired"
    }) => setQuoteOutcome(quoteId, next),
    onError: (err: Error) =>
      toast.error(err.message || "Failed to update outcome"),
    onSuccess: (_data, vars) =>
      toast.success(`Marked ${formatQuoteStatusLabel(vars.status)}`),
    onSettled: () => void invalidate(),
  })

  const revise = useMutation({
    mutationFn: (quoteId: string) => reviseQuote(quoteId),
    onError: (err: Error) =>
      toast.error(err.message || "Failed to revise quote"),
    onSuccess: (next) =>
      toast.success(`Revision ${next.quote.shortId} created`),
    onSettled: () => void invalidate(),
  })

  const booking = useMutation({
    mutationFn: (quoteId: string) => createBookingRequest(quoteId),
    onError: (err: Error) =>
      toast.error(err.message || "Failed to create booking"),
    onSuccess: () => toast.success("Booking request created"),
    onSettled: () => void invalidate(),
  })

  return { create, status, owner, send, outcome, revise, booking }
}
