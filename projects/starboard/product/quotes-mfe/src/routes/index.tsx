import { PlusIcon, RowsIcon, SquaresFourIcon } from "@phosphor-icons/react"
import { useForm } from "@tanstack/react-form"
import { createFileRoute, useNavigate } from "@tanstack/react-router"
import type { PaginationState } from "@tanstack/react-table"
import { useQueryErrorToast } from "@workspace/shell-kit"
import { Button } from "@workspace/ui/components/button"
import {
  ButtonGroup,
  ButtonGroupSeparator,
} from "@workspace/ui/components/button-group"
import { useEffect, useMemo, useState } from "react"

import { QuoteBoard } from "@/components/browse/quote-board"
import { QuoteBrowsePagination } from "@/components/browse/quote-browse-pagination"
import { QuoteIssueList } from "@/components/browse/quote-issue-list"
import { QuoteListFiltersForm } from "@/components/browse/quote-list-filters-form"
import { QuoteStatusVisibility } from "@/components/browse/quote-status-visibility"
import { QuotesTopBar } from "@/components/detail/quotes-topbar"
import { useQuoteListMutations } from "@/hooks/use-quote-list-mutations"
import { useQuoteListQuery } from "@/hooks/use-quote-list-query"
import {
  countActiveFilters,
  createEmptyQuoteListFilters,
  quoteListFiltersSchema,
  type QuoteListFilterValues,
} from "@/lib/quote-list-schema"
import {
  filtersFromSearch,
  quoteListSearchSchema,
  searchFromFilters,
} from "@/lib/quote-list-search"
import {
  type BrowseLayout,
  readBrowseLayout,
  writeBrowseLayout,
} from "@/lib/quote-display"

export const Route = createFileRoute("/")({
  validateSearch: quoteListSearchSchema,
  component: QuotesListPage,
})

const LIST_PAGE_SIZE = 20

function QuotesListPage() {
  const navigate = useNavigate()
  const search = Route.useSearch()
  const applied = useMemo(() => filtersFromSearch(search), [search])
  const [advancedOpen, setAdvancedOpen] = useState(false)
  const layout: BrowseLayout = search.layout ?? readBrowseLayout()
  const pageSize = LIST_PAGE_SIZE
  const pageIndex = search.page ?? 0

  const filters = {
    ...applied,
    limit: pageSize,
    offset: pageIndex * pageSize,
  }
  const listQuery = useQuoteListQuery(filters, layout === "list")
  const boardMetaQuery = useQuoteListQuery(
    { ...applied, limit: 1, offset: 0 },
    layout === "board"
  )
  const items = listQuery.data?.items ?? []
  const total =
    layout === "board"
      ? (boardMetaQuery.data?.total ?? 0)
      : (listQuery.data?.total ?? 0)
  const statusCounts =
    layout === "board"
      ? (boardMetaQuery.data?.statusCounts ?? {})
      : (listQuery.data?.statusCounts ?? {})
  const owners =
    layout === "board"
      ? (boardMetaQuery.data?.owners ?? [])
      : (listQuery.data?.owners ?? [])
  const loading =
    layout === "board" ? boardMetaQuery.isLoading : listQuery.isLoading
  const mutations = useQuoteListMutations(filters, owners)

  const form = useForm({
    defaultValues: applied,
    validators: {
      onSubmit: quoteListFiltersSchema,
    },
    onSubmit: ({ value }) => {
      applyNow(value)
    },
  })

  useEffect(() => {
    form.reset(applied)
  }, [applied, form])

  useQueryErrorToast(
    layout === "board" ? boardMetaQuery.error : listQuery.error
  )

  const ownerOptions = useMemo(
    () =>
      owners.map((owner) => ({
        value: owner.id,
        label: owner.name.trim() || owner.id,
      })),
    [owners]
  )

  const activeFilterCount = useMemo(
    () => countActiveFilters(applied),
    [applied]
  )

  function goSearch(
    nextFilters: QuoteListFilterValues,
    extras: { page?: number; layout?: BrowseLayout; cleared?: boolean } = {}
  ) {
    void navigate({
      to: "/",
      search: searchFromFilters(nextFilters, {
        page: extras.page ?? 0,
        layout: extras.layout ?? layout,
        cleared: extras.cleared,
      }),
      replace: true,
    })
  }

  function applyNow(values: QuoteListFilterValues) {
    const parsed = quoteListFiltersSchema.safeParse(values)
    if (!parsed.success) {
      void form.handleSubmit()
      return
    }
    goSearch(parsed.data, { page: 0 })
  }

  function clearFilters() {
    const cleared = createEmptyQuoteListFilters()
    form.reset(cleared)
    goSearch(cleared, { page: 0, cleared: true })
  }

  function setBrowseLayout(next: BrowseLayout) {
    writeBrowseLayout(next)
    goSearch(applied, { page: 0, layout: next })
  }

  function openQuote(quoteId: string) {
    void navigate({
      to: "/$quoteId",
      params: { quoteId },
    })
  }

  const pagination: PaginationState = { pageIndex, pageSize }

  useEffect(() => {
    if (layout !== "list" || !listQuery.data) return
    const maxPage = Math.max(0, Math.ceil(total / pageSize) - 1)
    if (pageIndex > maxPage) {
      goSearch(applied, { page: maxPage })
    }
  }, [applied, layout, listQuery.data, pageIndex, pageSize, total])

  const emptyMessage =
    activeFilterCount > 0
      ? "No quotes match these filters."
      : "No quotes yet. Create a draft to get started."

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
      <QuotesTopBar
        trailing={
          <Button
            size="sm"
            disabled={mutations.create.isPending}
            onClick={() => {
              void mutations.create.mutateAsync().then((detail) => {
                void navigate({
                  to: "/$quoteId",
                  params: { quoteId: detail.quote.id },
                })
              })
            }}
          >
            <PlusIcon className="size-4" />
            {mutations.create.isPending ? "Creating…" : "New quote"}
          </Button>
        }
      />
      <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-hidden p-4 md:p-6">
        <div className="shrink-0">
          <QuoteListFiltersForm
            form={form}
            ownerOptions={ownerOptions}
            advancedOpen={advancedOpen}
            onAdvancedOpenChange={setAdvancedOpen}
            activeFilterCount={activeFilterCount}
            onApplyNow={applyNow}
            onClearFilters={clearFilters}
            trailing={
              <div className="flex items-center gap-2">
                <QuoteStatusVisibility
                  selected={applied.status}
                  onSelectedChange={(status) => {
                    form.setFieldValue("status", status)
                    applyNow({ ...applied, status })
                  }}
                />

                <ButtonGroup aria-label="Quote layout">
                  <Button
                    type="button"
                    size="sm"
                    variant={layout === "list" ? "default" : "outline"}
                    aria-label="List view"
                    aria-pressed={layout === "list"}
                    className="h-8"
                    onClick={() => setBrowseLayout("list")}
                  >
                    <RowsIcon className="size-4" />
                  </Button>
                  <ButtonGroupSeparator />
                  <Button
                    type="button"
                    size="sm"
                    variant={layout === "board" ? "default" : "outline"}
                    aria-label="Board view"
                    aria-pressed={layout === "board"}
                    className="h-8"
                    onClick={() => setBrowseLayout("board")}
                  >
                    <SquaresFourIcon className="size-4" />
                  </Button>
                </ButtonGroup>
              </div>
            }
          />
        </div>

        <div className="min-h-0 flex-1 overflow-hidden">
          {layout === "board" ? (
            <QuoteBoard
              filters={applied}
              statusCounts={statusCounts}
              owners={owners}
              total={total}
              loading={loading}
              emptyMessage={emptyMessage}
              onOpen={openQuote}
              onStatusChange={(quoteId, status) =>
                mutations.status.mutateAsync({ quoteId, status })
              }
              onOwnerChange={(quoteId, ownerUserId) =>
                mutations.owner.mutateAsync({ quoteId, ownerUserId })
              }
              onSend={(quoteId) => mutations.send.mutateAsync(quoteId)}
              onMarkOutcome={(quoteId, status) =>
                mutations.outcome.mutateAsync({ quoteId, status })
              }
              onRevise={async (quoteId) => {
                const next = await mutations.revise.mutateAsync(quoteId)
                void navigate({
                  to: "/$quoteId",
                  params: { quoteId: next.quote.id },
                })
              }}
              onCreateBooking={async (quoteId) => {
                window.location.assign(`/bookings?quoteId=${quoteId}`)
              }}
            />
          ) : (
            <QuoteIssueList
              items={items}
              statusCounts={statusCounts}
              owners={owners}
              visibleStatuses={applied.status}
              loading={loading}
              emptyMessage={emptyMessage}
              onOpen={openQuote}
              onStatusChange={(quoteId, status) =>
                mutations.status.mutateAsync({ quoteId, status })
              }
              onOwnerChange={(quoteId, ownerUserId) =>
                mutations.owner.mutateAsync({ quoteId, ownerUserId })
              }
              onSend={(quoteId) => mutations.send.mutateAsync(quoteId)}
              onMarkOutcome={(quoteId, status) =>
                mutations.outcome.mutateAsync({ quoteId, status })
              }
              onRevise={async (quoteId) => {
                const next = await mutations.revise.mutateAsync(quoteId)
                void navigate({
                  to: "/$quoteId",
                  params: { quoteId: next.quote.id },
                })
              }}
              onCreateBooking={async (quoteId) => {
                window.location.assign(`/bookings?quoteId=${quoteId}`)
              }}
            />
          )}
        </div>

        {layout === "list" ? (
          <div className="shrink-0">
            <QuoteBrowsePagination
              total={total}
              pagination={pagination}
              disabled={loading}
              onPaginationChange={(next) => {
                goSearch(applied, { page: next.pageIndex, layout })
              }}
            />
          </div>
        ) : null}
      </div>
    </div>
  )
}
