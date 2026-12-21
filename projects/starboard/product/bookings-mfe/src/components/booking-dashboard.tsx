import {
  BoatIcon,
  PlusIcon,
  RowsIcon,
  SquaresFourIcon,
} from "@phosphor-icons/react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useNavigate, useSearch } from "@tanstack/react-router"
import { RemoteTopBar } from "@workspace/ui/components/remote-top-bar"
import { toast, useQueryErrorToast } from "@workspace/shell-kit"
import { Button } from "@workspace/ui/components/button"
import {
  ButtonGroup,
  ButtonGroupSeparator,
} from "@workspace/ui/components/button-group"
import { useMemo, useState } from "react"

import { BookingBoard } from "@/components/browse/booking-board"
import { BookingBrowsePagination } from "@/components/browse/booking-browse-pagination"
import { BookingCreateDialog } from "@/components/browse/booking-create-dialog"
import { BookingFilters } from "@/components/browse/booking-filters"
import { BookingIssueList } from "@/components/browse/booking-issue-list"
import { BookingStatusVisibility } from "@/components/browse/booking-status-visibility"
import {
  countActiveFilters,
  readBrowseLayout,
  writeBrowseLayout,
  type BookingListFilters,
  type BrowseLayout,
} from "@/lib/booking-display"
import {
  filtersFromSearch,
  parseBookingListSearch,
  searchFromFilters,
} from "@/lib/booking-list-search"
import { bookingKeys } from "@/lib/booking-query-keys"
import {
  cancelBooking,
  confirmBooking,
  createBooking,
  listBookings,
  listWonQuotes,
} from "@/lib/bookings-api"

const LIST_PAGE_SIZE = 20

export function BookingDashboard() {
  const navigate = useNavigate()
  const rawSearch = useSearch({ strict: false }) as Record<string, unknown>
  const search = useMemo(() => parseBookingListSearch(rawSearch), [rawSearch])
  const applied = useMemo(() => filtersFromSearch(search), [search])
  const layout: BrowseLayout = search.layout ?? readBrowseLayout()
  const pageIndex = search.page ?? 0
  const appliedKey = JSON.stringify(applied)
  const [draftState, setDraftState] = useState({
    appliedKey,
    filters: applied,
  })
  if (draftState.appliedKey !== appliedKey) {
    setDraftState({ appliedKey, filters: applied })
  }
  const draft =
    draftState.appliedKey === appliedKey ? draftState.filters : applied
  const [createOpen, setCreateOpen] = useState(false)
  const dialogOpen = createOpen || Boolean(search.quoteId)
  const queryClient = useQueryClient()

  const quotesQuery = useQuery({
    queryKey: bookingKeys.wonQuotes(),
    queryFn: listWonQuotes,
  })
  const bookingsQuery = useQuery({
    queryKey: bookingKeys.list(applied),
    queryFn: () =>
      listBookings({
        q: applied.q,
        customer: applied.customer,
        mode: applied.mode,
        status: applied.status,
      }),
  })
  useQueryErrorToast(quotesQuery.error)
  useQueryErrorToast(bookingsQuery.error)

  const items = bookingsQuery.data?.items ?? []
  const statusCounts = bookingsQuery.data?.statusCounts ?? {}
  const total = bookingsQuery.data?.total ?? 0
  const pageItems =
    layout === "list"
      ? items.slice(
          pageIndex * LIST_PAGE_SIZE,
          (pageIndex + 1) * LIST_PAGE_SIZE
        )
      : items
  const activeFilterCount = countActiveFilters(applied)

  function goSearch(
    nextFilters: BookingListFilters,
    extras: {
      page?: number
      layout?: BrowseLayout
      quoteId?: string
      cleared?: boolean
    } = {}
  ) {
    void navigate({
      to: "/",
      search: searchFromFilters(nextFilters, {
        page: extras.page ?? 0,
        layout: extras.layout ?? layout,
        quoteId: extras.quoteId,
        cleared: extras.cleared,
      }),
      replace: true,
    })
  }

  function applyFilters(next: BookingListFilters) {
    setDraftState({ appliedKey, filters: next })
    goSearch(next, { page: 0, quoteId: search.quoteId })
  }

  const invalidateBookings = () =>
    queryClient.invalidateQueries({ queryKey: bookingKeys.all })

  const create = useMutation({
    mutationFn: createBooking,
    onSuccess: (item) => {
      void invalidateBookings()
      setCreateOpen(false)
      void navigate({ to: "/$bookingId", params: { bookingId: item.id } })
    },
    onError: (err: Error) => toast.error(err.message),
  })

  const emptyMessage =
    activeFilterCount > 0
      ? "No bookings match these filters."
      : "No bookings yet. Create one from a won quote."

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
      <RemoteTopBar
        icon={<BoatIcon />}
        rootLabel="Bookings"
        trailing={
          <Button size="sm" onClick={() => setCreateOpen(true)}>
            <PlusIcon className="size-4" />
            New booking
          </Button>
        }
      />
      <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-hidden p-4 md:p-6">
        <div className="shrink-0">
          <BookingFilters
            filters={draft}
            onChange={(next) => setDraftState({ appliedKey, filters: next })}
            onApply={applyFilters}
            trailing={
              <div className="flex items-center gap-2">
                <BookingStatusVisibility
                  selected={applied.status}
                  onSelectedChange={(status) =>
                    applyFilters({ ...applied, status })
                  }
                />
                <ButtonGroup aria-label="Booking layout">
                  <Button
                    type="button"
                    size="sm"
                    variant={layout === "list" ? "default" : "outline"}
                    aria-label="List view"
                    aria-pressed={layout === "list"}
                    className="h-8"
                    onClick={() => {
                      writeBrowseLayout("list")
                      goSearch(applied, { page: 0, layout: "list" })
                    }}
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
                    onClick={() => {
                      writeBrowseLayout("board")
                      goSearch(applied, { page: 0, layout: "board" })
                    }}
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
            <BookingBoard
              items={pageItems}
              statusCounts={statusCounts}
              visibleStatuses={applied.status}
              loading={bookingsQuery.isLoading}
              emptyMessage={emptyMessage}
              onOpen={(bookingId) => {
                void navigate({ to: "/$bookingId", params: { bookingId } })
              }}
              onConfirm={async (bookingId) => {
                await confirmBooking(bookingId)
                void invalidateBookings()
              }}
              onCancel={async (bookingId) => {
                await cancelBooking(bookingId)
                void invalidateBookings()
              }}
              onStatusChange={async (bookingId, status) => {
                if (status === "confirmed") await confirmBooking(bookingId)
                if (status === "cancelled") await cancelBooking(bookingId)
                void invalidateBookings()
              }}
            />
          ) : (
            <BookingIssueList
              items={pageItems}
              statusCounts={statusCounts}
              visibleStatuses={applied.status}
              loading={bookingsQuery.isLoading}
              emptyMessage={emptyMessage}
              onOpen={(bookingId) => {
                void navigate({ to: "/$bookingId", params: { bookingId } })
              }}
              onStatusChange={async (bookingId, status) => {
                if (status === "confirmed") await confirmBooking(bookingId)
                if (status === "cancelled") await cancelBooking(bookingId)
                void invalidateBookings()
              }}
            />
          )}
        </div>

        {layout === "list" ? (
          <div className="shrink-0">
            <BookingBrowsePagination
              total={total}
              pagination={{ pageIndex, pageSize: LIST_PAGE_SIZE }}
              disabled={bookingsQuery.isLoading}
              onPaginationChange={(next) => {
                goSearch(applied, { page: next.pageIndex, layout })
              }}
            />
          </div>
        ) : null}
      </div>

      <BookingCreateDialog
        open={dialogOpen}
        quotes={quotesQuery.data ?? []}
        initialQuoteId={search.quoteId}
        pending={create.isPending}
        onOpenChange={(open) => {
          setCreateOpen(open)
          if (!open && search.quoteId) goSearch(applied, { page: pageIndex })
        }}
        onCreate={(input) => create.mutate(input)}
      />
    </div>
  )
}
