import {
  CaretDownIcon,
  MagnifyingGlassIcon,
  PlusIcon,
  RowsIcon,
  SquaresFourIcon,
} from "@phosphor-icons/react"
import { useForm } from "@tanstack/react-form"
import { createFileRoute, useNavigate } from "@tanstack/react-router"
import type { PaginationState } from "@tanstack/react-table"
import {
  COMPANY_TYPES,
  FINAL_QUOTE_STATUSES,
  formatQuoteStatusLabel,
  PENDING_QUOTE_STATUSES,
  QUOTE_LIST_MODES,
  type QuoteStatus,
} from "@workspace/quotes"
import { toast } from "@workspace/shell-kit"
import { Button } from "@workspace/ui/components/button"
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@workspace/ui/components/collapsible"
import { Input } from "@workspace/ui/components/input"
import { Label } from "@workspace/ui/components/label"
import {
  Tabs,
  TabsList,
  TabsTrigger,
} from "@workspace/ui/components/tabs"
import {
  ToggleGroup,
  ToggleGroupItem,
} from "@workspace/ui/components/toggle-group"
import { useCallback, useEffect, useMemo, useState } from "react"

import { DateRangePickerInput } from "@/components/shared/date-range-picker-input"
import { FilterCombobox } from "@/components/shared/filter-combobox"
import { LocationCombobox } from "@/components/lanes/location-combobox"
import { MultiSelectFilter } from "@/components/shared/multi-select-filter"
import { QuoteBoard } from "@/components/browse/quote-board"
import { QuoteBrowsePagination } from "@/components/browse/quote-browse-pagination"
import { QuoteIssueList } from "@/components/browse/quote-issue-list"
import type { QuoteOwnerOption } from "@/components/shared/quote-owner-select"
import { QuotesTopBar } from "@/components/detail/quotes-topbar"
import {
  countActiveFilters,
  createEmptyQuoteListFilters,
  defaultQuoteListFilters,
  quoteListFiltersSchema,
  type QuoteListFilterValues,
} from "@/lib/quote-list-schema"
import {
  type BrowseLayout,
  type BrowseView,
  readBrowseLayout,
  writeBrowseLayout,
} from "@/lib/quote-display"
import {
  createBookingRequest,
  createQuote,
  listQuotes,
  reviseQuote,
  sendQuote,
  setQuoteOutcome,
  updateQuoteOwner,
  updateQuoteStatus,
  type QuoteListItem,
} from "@/lib/quotes-api"

export const Route = createFileRoute("/")({
  component: QuotesListPage,
})

const modeOptions = QUOTE_LIST_MODES.map((mode) => ({
  value: mode.value,
  label: mode.label,
}))

const companyTypeOptions = COMPANY_TYPES.map((type) => ({
  value: type.value,
  label: type.label,
}))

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
  const [items, setItems] = useState<QuoteListItem[]>([])
  const [total, setTotal] = useState(0)
  const [statusCounts, setStatusCounts] = useState<Record<string, number>>({})
  const [owners, setOwners] = useState<QuoteOwnerOption[]>([])
  const [pending, setPending] = useState(false)
  const [loading, setLoading] = useState(true)
  const [advancedOpen, setAdvancedOpen] = useState(false)
  const [layout, setLayout] = useState<BrowseLayout>(() => readBrowseLayout())
  const [formDefaults, setFormDefaults] = useState(() =>
    defaultQuoteListFilters()
  )
  const [applied, setApplied] = useState<QuoteListFilterValues>(formDefaults)
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: layout === "board" ? BOARD_PAGE_SIZE : LIST_PAGE_SIZE,
  })

  const browseView = inferView(applied.status)

  const form = useForm({
    defaultValues: formDefaults,
    validators: {
      onSubmit: quoteListFiltersSchema,
    },
    onSubmit: ({ value }) => {
      setApplied(value)
      setPagination((prev) => ({ ...prev, pageIndex: 0 }))
    },
  })

  const ownerOptions = useMemo(
    () =>
      owners.map((owner) => ({
        value: owner.id,
        label: owner.name.trim() || owner.id,
      })),
    [owners]
  )

  const handleStatusChange = useCallback(
    async (quoteId: string, status: QuoteStatus) => {
      let previous: string | undefined
      setItems((current) => {
        previous = current.find((item) => item.id === quoteId)?.status
        return current.map((item) =>
          item.id === quoteId ? { ...item, status } : item
        )
      })
      setStatusCounts((counts) => {
        if (!previous || previous === status) return counts
        return {
          ...counts,
          [previous]: Math.max(0, (counts[previous] ?? 0) - 1),
          [status]: (counts[status] ?? 0) + 1,
        }
      })
      try {
        await updateQuoteStatus(quoteId, status)
        toast.success(`Marked ${formatQuoteStatusLabel(status)}`)
      } catch (err) {
        const revertTo = previous
        if (revertTo) {
          setItems((current) =>
            current.map((item) =>
              item.id === quoteId ? { ...item, status: revertTo } : item
            )
          )
          setStatusCounts((counts) => ({
            ...counts,
            [status]: Math.max(0, (counts[status] ?? 0) - 1),
            [revertTo]: (counts[revertTo] ?? 0) + 1,
          }))
        }
        toast.error(
          err instanceof Error ? err.message : "Failed to update status"
        )
        throw err
      }
    },
    []
  )

  const handleOwnerChange = useCallback(
    async (quoteId: string, ownerUserId: string | null) => {
      let previous: Pick<QuoteListItem, "ownerUserId" | "ownerName"> | undefined
      const nextName =
        ownerUserId == null
          ? null
          : (owners.find((owner) => owner.id === ownerUserId)?.name.trim() ??
            ownerUserId)
      setItems((current) => {
        const row = current.find((item) => item.id === quoteId)
        if (row) {
          previous = {
            ownerUserId: row.ownerUserId,
            ownerName: row.ownerName,
          }
        }
        return current.map((item) =>
          item.id === quoteId
            ? { ...item, ownerUserId, ownerName: nextName }
            : item
        )
      })
      try {
        await updateQuoteOwner(quoteId, ownerUserId)
        toast.success(
          ownerUserId == null
            ? "Owner cleared"
            : `Assigned to ${nextName ?? "owner"}`
        )
      } catch (err) {
        if (previous) {
          const revertTo = previous
          setItems((current) =>
            current.map((item) =>
              item.id === quoteId
                ? {
                    ...item,
                    ownerUserId: revertTo.ownerUserId,
                    ownerName: revertTo.ownerName,
                  }
                : item
            )
          )
        }
        toast.error(
          err instanceof Error ? err.message : "Failed to update owner"
        )
        throw err
      }
    },
    [owners]
  )

  const applyLocalStatus = useCallback(
    (quoteId: string, status: string, previous?: string) => {
      setItems((current) =>
        current.map((item) =>
          item.id === quoteId ? { ...item, status } : item
        )
      )
      if (!previous || previous === status) return
      setStatusCounts((counts) => ({
        ...counts,
        [previous]: Math.max(0, (counts[previous] ?? 0) - 1),
        [status]: (counts[status] ?? 0) + 1,
      }))
    },
    []
  )

  const handleSend = useCallback(
    async (quoteId: string) => {
      const previous = items.find((item) => item.id === quoteId)?.status
      try {
        const next = await sendQuote(quoteId)
        applyLocalStatus(quoteId, next.quote.status, previous)
        toast.success("Quote sent")
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "Failed to send quote")
        throw err
      }
    },
    [applyLocalStatus, items]
  )

  const handleMarkOutcome = useCallback(
    async (quoteId: string, status: "won" | "loss" | "expired") => {
      const previous = items.find((item) => item.id === quoteId)?.status
      try {
        const next = await setQuoteOutcome(quoteId, status)
        applyLocalStatus(quoteId, next.quote.status, previous)
        toast.success(`Marked ${formatQuoteStatusLabel(status)}`)
      } catch (err) {
        toast.error(
          err instanceof Error ? err.message : "Failed to update outcome"
        )
        throw err
      }
    },
    [applyLocalStatus, items]
  )

  const handleRevise = useCallback(
    async (quoteId: string) => {
      try {
        const next = await reviseQuote(quoteId)
        toast.success(`Revision ${next.quote.shortId} created`)
        void navigate({
          to: "/$quoteId",
          params: { quoteId: next.quote.id },
        })
      } catch (err) {
        toast.error(
          err instanceof Error ? err.message : "Failed to revise quote"
        )
        throw err
      }
    },
    [navigate]
  )

  const handleCreateBooking = useCallback(async (quoteId: string) => {
    try {
      await createBookingRequest(quoteId)
      toast.success("Booking request created")
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to create booking"
      )
      throw err
    }
  }, [])

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    void listQuotes({
      ...applied,
      limit: pagination.pageSize,
      offset: pagination.pageIndex * pagination.pageSize,
    })
      .then((body) => {
        if (cancelled) return
        setItems(body.items)
        setTotal(body.total)
        setStatusCounts(body.statusCounts ?? {})
        setOwners(body.owners)
        const maxPage = Math.max(
          0,
          Math.ceil(body.total / pagination.pageSize) - 1
        )
        if (pagination.pageIndex > maxPage) {
          setPagination((prev) => ({ ...prev, pageIndex: maxPage }))
        }
      })
      .catch((err: Error) => {
        if (!cancelled) {
          setItems([])
          setTotal(0)
          setStatusCounts({})
          toast.error(err.message)
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [applied, pagination.pageIndex, pagination.pageSize])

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

  function applyNow(values: QuoteListFilterValues) {
    const parsed = quoteListFiltersSchema.safeParse(values)
    if (!parsed.success) {
      void form.handleSubmit()
      return
    }
    setApplied(parsed.data)
    setPagination((prev) => ({ ...prev, pageIndex: 0 }))
  }

  function clearFilters() {
    const cleared = createEmptyQuoteListFilters()
    setFormDefaults(cleared)
    form.reset(cleared)
    setApplied(cleared)
    setPagination((prev) => ({ ...prev, pageIndex: 0 }))
  }

  function setBrowseView(view: BrowseView) {
    const status = statusesForView(view)
    form.setFieldValue("status", status)
    applyNow({ ...form.state.values, status })
  }

  function setBrowseLayout(next: BrowseLayout) {
    setLayout(next)
    writeBrowseLayout(next)
    setPagination({
      pageIndex: 0,
      pageSize: next === "board" ? BOARD_PAGE_SIZE : LIST_PAGE_SIZE,
    })
  }

  function openQuote(quoteId: string) {
    void navigate({
      to: "/$quoteId",
      params: { quoteId },
    })
  }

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
            disabled={pending}
            onClick={() => {
              setPending(true)
              void createQuote()
                .then((detail) => {
                  void navigate({
                    to: "/$quoteId",
                    params: { quoteId: detail.quote.id },
                  })
                })
                .catch((err: Error) => toast.error(err.message))
                .finally(() => setPending(false))
            }}
          >
            <PlusIcon className="size-4" />
            {pending ? "Creating…" : "New quote"}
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

      <form
        className="flex flex-col gap-3"
        onSubmit={(event) => {
          event.preventDefault()
          event.stopPropagation()
          void form.handleSubmit()
        }}
      >
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <form.Field name="ownerUserId">
            {(field) => (
              <FilterCombobox
                value={field.state.value}
                options={ownerOptions}
                emptyLabel="All owners"
                placeholder="All owners"
                aria-label="Owner"
                onValueChange={(value) => {
                  field.handleChange(value)
                  applyNow({ ...form.state.values, ownerUserId: value })
                }}
              />
            )}
          </form.Field>

          <form.Field name="mode">
            {(field) => (
              <MultiSelectFilter
                label="Mode"
                showLabel={false}
                options={modeOptions}
                value={field.state.value}
                emptyLabel="All modes"
                onValueChange={(value) => {
                  field.handleChange(value)
                  applyNow({ ...form.state.values, mode: value })
                }}
              />
            )}
          </form.Field>

          <form.Field name="customer">
            {(field) => (
              <div className="relative">
                <MagnifyingGlassIcon className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
                <Input
                  className="pl-8"
                  placeholder="Search customer"
                  aria-label="Customer"
                  value={field.state.value}
                  onBlur={() => {
                    field.handleBlur()
                    applyNow({
                      ...form.state.values,
                      customer: field.state.value,
                    })
                  }}
                  onChange={(e) => field.handleChange(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault()
                      applyNow({
                        ...form.state.values,
                        customer: field.state.value,
                      })
                    }
                  }}
                />
              </div>
            )}
          </form.Field>

          <form.Field name="q">
            {(field) => (
              <div className="relative">
                <MagnifyingGlassIcon className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
                <Input
                  className="pl-8 font-mono"
                  placeholder="Search ID"
                  aria-label="Quote ID"
                  value={field.state.value}
                  onBlur={() => {
                    field.handleBlur()
                    applyNow({ ...form.state.values, q: field.state.value })
                  }}
                  onChange={(e) => field.handleChange(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault()
                      applyNow({ ...form.state.values, q: field.state.value })
                    }
                  }}
                />
              </div>
            )}
          </form.Field>
        </div>

        <Collapsible open={advancedOpen} onOpenChange={setAdvancedOpen}>
          <div className="flex flex-wrap items-center gap-3">
            <CollapsibleTrigger
              render={
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="gap-1.5 px-0 text-muted-foreground hover:bg-transparent hover:text-foreground aria-expanded:bg-transparent aria-expanded:text-muted-foreground dark:hover:bg-transparent dark:aria-expanded:bg-transparent"
                />
              }
            >
              More filters
              <CaretDownIcon
                className={`size-3.5 transition-transform ${advancedOpen ? "rotate-180" : ""}`}
              />
            </CollapsibleTrigger>
            {activeFilterCount > 0 ? (
              <Button
                type="button"
                size="sm"
                variant="ghost"
                className="text-muted-foreground"
                onClick={clearFilters}
              >
                Clear all
              </Button>
            ) : null}
          </div>

          <CollapsibleContent className="flex flex-col gap-3 pt-3">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <form.Field name="companyType">
                {(field) => (
                  <MultiSelectFilter
                    label="Company type"
                    options={companyTypeOptions}
                    value={field.state.value}
                    emptyLabel="All types"
                    onValueChange={(value) => {
                      field.handleChange(value)
                      applyNow({ ...form.state.values, companyType: value })
                    }}
                  />
                )}
              </form.Field>

              <div className="flex flex-col gap-1.5">
                <Label>Created within date range</Label>
                <form.Subscribe
                  selector={(state) =>
                    [state.values.createdFrom, state.values.createdTo] as const
                  }
                >
                  {([createdFrom, createdTo]) => (
                    <DateRangePickerInput
                      startDate={createdFrom}
                      endDate={createdTo}
                      opens="right"
                      placeholder="Select created range"
                      aria-label="Created within date range"
                      onRangeChange={({ startDate, endDate }) => {
                        form.setFieldValue("createdFrom", startDate)
                        form.setFieldValue("createdTo", endDate)
                        applyNow({
                          ...form.state.values,
                          createdFrom: startDate,
                          createdTo: endDate,
                        })
                      }}
                    />
                  )}
                </form.Subscribe>
              </div>

              <div className="flex flex-col gap-1.5">
                <Label>Expiring within date range</Label>
                <form.Subscribe
                  selector={(state) =>
                    [state.values.expiringFrom, state.values.expiringTo] as const
                  }
                >
                  {([expiringFrom, expiringTo]) => (
                    <DateRangePickerInput
                      startDate={expiringFrom}
                      endDate={expiringTo}
                      opens="right"
                      placeholder="Select expiring range"
                      aria-label="Expiring within date range"
                      onRangeChange={({ startDate, endDate }) => {
                        form.setFieldValue("expiringFrom", startDate)
                        form.setFieldValue("expiringTo", endDate)
                        applyNow({
                          ...form.state.values,
                          expiringFrom: startDate,
                          expiringTo: endDate,
                        })
                      }}
                    />
                  )}
                </form.Subscribe>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <form.Field name="origin">
                {(field) => (
                  <div className="flex flex-col gap-1.5">
                    <Label>Origin</Label>
                    <LocationCombobox
                      value={field.state.value}
                      aria-label="Origin"
                      placeholder="Name or UNLOCODE"
                      onValueChange={(value) => {
                        field.handleChange(value)
                        applyNow({ ...form.state.values, origin: value })
                      }}
                    />
                  </div>
                )}
              </form.Field>

              <form.Field name="pol">
                {(field) => (
                  <div className="flex flex-col gap-1.5">
                    <Label>POL</Label>
                    <LocationCombobox
                      value={field.state.value}
                      aria-label="POL"
                      placeholder="Name or UNLOCODE"
                      onValueChange={(value) => {
                        field.handleChange(value)
                        applyNow({ ...form.state.values, pol: value })
                      }}
                    />
                  </div>
                )}
              </form.Field>

              <form.Field name="pod">
                {(field) => (
                  <div className="flex flex-col gap-1.5">
                    <Label>POD</Label>
                    <LocationCombobox
                      value={field.state.value}
                      aria-label="POD"
                      placeholder="Name or UNLOCODE"
                      onValueChange={(value) => {
                        field.handleChange(value)
                        applyNow({ ...form.state.values, pod: value })
                      }}
                    />
                  </div>
                )}
              </form.Field>

              <form.Field name="destination">
                {(field) => (
                  <div className="flex flex-col gap-1.5">
                    <Label>Destination</Label>
                    <LocationCombobox
                      value={field.state.value}
                      aria-label="Destination"
                      placeholder="Name or UNLOCODE"
                      onValueChange={(value) => {
                        field.handleChange(value)
                        applyNow({ ...form.state.values, destination: value })
                      }}
                    />
                  </div>
                )}
              </form.Field>
            </div>
          </CollapsibleContent>
        </Collapsible>
      </form>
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
            onStatusChange={handleStatusChange}
            onOwnerChange={handleOwnerChange}
            onSend={handleSend}
            onMarkOutcome={handleMarkOutcome}
            onRevise={handleRevise}
            onCreateBooking={handleCreateBooking}
          />
        ) : (
          <QuoteIssueList
            items={items}
            statusCounts={statusCounts}
            owners={owners}
            loading={loading}
            emptyMessage={emptyMessage}
            onOpen={openQuote}
            onStatusChange={handleStatusChange}
            onOwnerChange={handleOwnerChange}
            onSend={handleSend}
            onMarkOutcome={handleMarkOutcome}
            onRevise={handleRevise}
            onCreateBooking={handleCreateBooking}
          />
        )}
      </div>

      <div className="shrink-0">
        <QuoteBrowsePagination
          total={total}
          pagination={pagination}
          disabled={loading}
          onPaginationChange={setPagination}
        />
      </div>
      </div>
    </div>
  )
}
