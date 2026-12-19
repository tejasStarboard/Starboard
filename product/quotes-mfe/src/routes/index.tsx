import {
  PlusIcon,
  RowsIcon,
  SquaresFourIcon,
} from "@phosphor-icons/react"
import { useForm } from "@tanstack/react-form"
import { createFileRoute, useNavigate } from "@tanstack/react-router"
import type { PaginationState } from "@tanstack/react-table"
import {
  FINAL_QUOTE_STATUSES,
  PENDING_QUOTE_STATUSES,
  type QuoteStatus,
} from "@workspace/quotes"
import { useQueryErrorToast } from "@workspace/shell-kit"
import { Button } from "@workspace/ui/components/button"
import {
  Tabs,
  TabsList,
  TabsTrigger,
} from "@workspace/ui/components/tabs"
import {
  ToggleGroup,
  ToggleGroupItem,
} from "@workspace/ui/components/toggle-group"
import { useEffect, useMemo, useState } from "react"

import { QuoteBoard } from "@/components/browse/quote-board"
import { QuoteBrowsePagination } from "@/components/browse/quote-browse-pagination"
import { QuoteIssueList } from "@/components/browse/quote-issue-list"
import { QuoteListFiltersForm } from "@/components/browse/quote-list-filters-form"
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
  type BrowseView,
  readBrowseLayout,
  writeBrowseLayout,
} from "@/lib/quote-display"

export const Route = createFileRoute("/")({
  validateSearch: quoteListSearchSchema,
  component: QuotesListPage,
})

const LIST_PAGE_SIZE = 20
const BOARD_PAGE_SIZE = 100

function statusesForView(view: BrowseView): QuoteStatus[] {
  if (view === "pending") return [...PENDING_QUOTE_STATUSES]
  if (view === "final") return [...FINAL_QUOTE_STATUSES]
  return []
}

function inferView(status: string[]): BrowseView {
  if (status.length === 0) return "all"
  const pending = PENDING_QUOTE_STATUSES.every((s) => status.includes(s))
  const onlyPending =
    pending && status.every((s) =>
      (PENDING_QUOTE_STATUSES as readonly string[]).includes(s)
    )
  if (onlyPending && status.length === PENDING_QUOTE_STATUSES.length) {
    return "pending"
  }
  const final = FINAL_QUOTE_STATUSES.every((s) => status.includes(s))
  const onlyFinal =
    final &&
    status.every((s) => (FINAL_QUOTE_STATUSES as readonly string[]).includes(s))
  if (onlyFinal && status.length === FINAL_QUOTE_STATUSES.length) {
    return "final"
  }
  return "all"
}

function QuotesListPage() {
  const navigate = useNavigate()
  const search = Route.useSearch()
  const applied = useMemo(() => filtersFromSearch(search), [search])
  const [advancedOpen, setAdvancedOpen] = useState(false)
  const layout: BrowseLayout = search.layout ?? readBrowseLayout()
  const pageSize = layout === "board" ? BOARD_PAGE_SIZE : LIST_PAGE_SIZE
  const pageIndex = search.page ?? 0

  const filters = {
    ...applied,
    limit: pageSize,
    offset: pageIndex * pageSize,
  }
  const listQuery = useQuoteListQuery(filters)
  const items = listQuery.data?.items ?? []
  const total = listQuery.data?.total ?? 0
  const statusCounts = listQuery.data?.statusCounts ?? {}
  const owners = listQuery.data?.owners ?? []
  const loading = listQuery.isLoading
  const mutations = useQuoteListMutations(filters, owners)

  const browseView = inferView(applied.status)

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

  useQueryErrorToast(listQuery.error)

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

  const pendingCount = useMemo(
    () =>
      PENDING_QUOTE_STATUSES.reduce(
        (sum, status) => sum + (statusCounts[status] ?? 0),
        0
      ),
    [statusCounts]
  )

  const finalCount = useMemo(
    () =>
      FINAL_QUOTE_STATUSES.reduce(
        (sum, status) => sum + (statusCounts[status] ?? 0),
        0
      ),
    [statusCounts]
  )

  const allCount = useMemo(
    () =>
      Object.values(statusCounts).reduce((sum, count) => sum + count, 0) ||
      total,
    [statusCounts, total]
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

  function setBrowseView(view: BrowseView) {
    const status = statusesForView(view)
    form.setFieldValue("status", status)
    applyNow({ ...form.state.values, status })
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
    if (!listQuery.data) return
    const maxPage = Math.max(0, Math.ceil(total / pageSize) - 1)
    if (pageIndex > maxPage) {
      goSearch(applied, { page: maxPage })
    }
  }, [applied, listQuery.data, pageIndex, pageSize, total])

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
      <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-hidden p-6">
      <div className="flex shrink-0 flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Tabs
          value={browseView}
          onValueChange={(value) => {
            if (value === "pending" || value === "final" || value === "all") {
              setBrowseView(value)
            }
          }}
        >
          <TabsList variant="line">
            <TabsTrigger value="pending">
              Pending
              <span className="tabular-nums text-muted-foreground">
                {pendingCount}
              </span>
            </TabsTrigger>
            <TabsTrigger value="final">
              Final
              <span className="tabular-nums text-muted-foreground">
                {finalCount}
              </span>
            </TabsTrigger>
            <TabsTrigger value="all">
              All
              <span className="tabular-nums text-muted-foreground">
                {allCount}
              </span>
            </TabsTrigger>
          </TabsList>
        </Tabs>

        <ToggleGroup
          value={[layout]}
          onValueChange={(next) => {
            const value = next[0]
            if (value === "list" || value === "board") setBrowseLayout(value)
          }}
          className="h-8"
        >
          <ToggleGroupItem value="list" aria-label="List view">
            <RowsIcon className="size-4" />
            List
          </ToggleGroupItem>
          <ToggleGroupItem value="board" aria-label="Board view">
            <SquaresFourIcon className="size-4" />
            Board
          </ToggleGroupItem>
        </ToggleGroup>
      </div>

      <QuoteListFiltersForm
        form={form}
        ownerOptions={ownerOptions}
        advancedOpen={advancedOpen}
        onAdvancedOpenChange={setAdvancedOpen}
        activeFilterCount={activeFilterCount}
        onApplyNow={applyNow}
        onClearFilters={clearFilters}
      />
      </div>

      <div className="min-h-0 flex-1 overflow-hidden">
        {layout === "board" ? (
          <QuoteBoard
            items={items}
            statusCounts={statusCounts}
            view={browseView}
            owners={owners}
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
            onCreateBooking={(quoteId) =>
              mutations.booking.mutateAsync(quoteId)
            }
          />
        ) : (
          <QuoteIssueList
            items={items}
            statusCounts={statusCounts}
            owners={owners}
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
            onCreateBooking={(quoteId) =>
              mutations.booking.mutateAsync(quoteId)
            }
          />
        )}
      </div>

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
      </div>
    </div>
  )
}
