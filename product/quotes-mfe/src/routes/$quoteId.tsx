import { TrayIcon } from "@phosphor-icons/react"
import { useForm } from "@tanstack/react-form"
import { createFileRoute, useNavigate } from "@tanstack/react-router"
import {
  formatMoney,
  formatQuoteStatusLabel,
  parseNumeric,
  quoteStatusCapabilities,
  type QuoteStatus,
} from "@workspace/quotes"
import { toast } from "@workspace/shell-kit"
import { Button } from "@workspace/ui/components/button"
import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
} from "@workspace/ui/components/resizable"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@workspace/ui/components/sheet"
import { Skeleton } from "@workspace/ui/components/skeleton"
import { useEffect, useMemo, useState, useSyncExternalStore } from "react"

import { LanePanel } from "@/components/lanes/lane-panel"
import { RateOptionsSection } from "@/components/rates/rate-options-section"
import { LaneTabs } from "@/components/lanes/lane-tabs"
import type { QuoteOwnerOption } from "@/components/shared/quote-owner-select"
import { QuotePropertiesPanel } from "@/components/detail/quote-properties-panel"
import { QuotesTopBar } from "@/components/detail/quotes-topbar"
import {
  buildSavePayload,
  createEmptyLane,
  quoteDetailToFormValues,
  quoteDraftFormSchema,
  type LaneDraftValues,
  type QuoteDraftFormValues,
} from "@/lib/quote-form-schema"
import {
  applyOffer,
  applyPricingTier,
  createBookingRequest,
  exportQuotePdf,
  getQuote,
  listBookingRequests,
  listPricingTiers,
  listQuoteEvents,
  listQuotes,
  reviseQuote,
  saveQuote,
  searchRates,
  sendQuote,
  setQuoteOutcome,
  updateQuoteOwner,
  updateQuoteStatus,
  type BookingRequest,
  type PricingTier,
  type QuoteDetail,
  type QuoteEvent,
} from "@/lib/quotes-api"

export const Route = createFileRoute("/$quoteId")({
  component: QuoteDetailPage,
})

function subscribeLg(onChange: () => void) {
  const media = window.matchMedia("(min-width: 1024px)")
  media.addEventListener("change", onChange)
  return () => media.removeEventListener("change", onChange)
}

function getLgSnapshot() {
  return window.matchMedia("(min-width: 1024px)").matches
}

function useIsDesktop() {
  return useSyncExternalStore(subscribeLg, getLgSnapshot, () => true)
}

function QuoteDetailLayout({
  main,
  side,
}: {
  main: React.ReactNode
  side?: React.ReactNode
}) {
  const isDesktop = useIsDesktop()

  if (!isDesktop) {
    return (
      <div className="flex min-h-0 flex-1 flex-col overflow-hidden">{main}</div>
    )
  }

  return (
    <ResizablePanelGroup
      id="quote-detail"
      orientation="horizontal"
      className="min-h-0 flex-1"
    >
      <ResizablePanel
        id="quote-main"
        defaultSize="72"
        minSize="40"
        className="min-h-0 min-w-0"
      >
        {main}
      </ResizablePanel>
      <ResizableHandle withHandle />
      <ResizablePanel
        id="quote-properties"
        defaultSize="28"
        minSize={260}
        maxSize="48"
        className="min-h-0 min-w-0"
      >
        {side}
      </ResizablePanel>
    </ResizablePanelGroup>
  )
}

function QuoteDetailPage() {
  const { quoteId } = Route.useParams()
  const navigate = useNavigate()
  const [detail, setDetail] = useState<QuoteDetail | null>(null)
  const [events, setEvents] = useState<QuoteEvent[]>([])
  const [bookings, setBookings] = useState<BookingRequest[]>([])
  const [tiers, setTiers] = useState<PricingTier[]>([])
  const [owners, setOwners] = useState<QuoteOwnerOption[]>([])
  const [customerOptions, setCustomerOptions] = useState<
    Array<{ value: string; label: string }>
  >([])
  const [labelSuggestions, setLabelSuggestions] = useState<string[]>([])
  const [defaultTierId, setDefaultTierId] = useState("")
  const [actionPending, setActionPending] = useState(false)

  useEffect(() => {
    let cancelled = false
    void Promise.all([
      getQuote(quoteId),
      listPricingTiers(),
      listQuoteEvents(quoteId).catch(() => [] as QuoteEvent[]),
      listBookingRequests(quoteId).catch(() => [] as BookingRequest[]),
      listQuotes({ limit: 100 }).catch(() => null),
    ])
      .then(([next, nextTiers, nextEvents, nextBookings, list]) => {
        if (cancelled) return
        setDetail(next)
        setTiers(nextTiers)
        setEvents(nextEvents)
        setBookings(nextBookings)
        setOwners(list?.owners ?? [])
        const customers = new Map<string, string>()
        const labels = new Map<string, string>()
        for (const item of list?.items ?? []) {
          const name = item.customerNameSnapshot?.trim()
          if (name) customers.set(name.toLowerCase(), name)
          for (const label of item.labels ?? []) {
            const trimmed = label.trim()
            if (trimmed) labels.set(trimmed.toLowerCase(), trimmed)
          }
        }
        const current = next.quote.customerNameSnapshot?.trim()
        if (current) customers.set(current.toLowerCase(), current)
        for (const label of next.quote.labels ?? []) {
          const trimmed = label.trim()
          if (trimmed) labels.set(trimmed.toLowerCase(), trimmed)
        }
        setCustomerOptions(
          [...customers.values()]
            .sort((a, b) => a.localeCompare(b))
            .map((name) => ({ value: name, label: name }))
        )
        setLabelSuggestions(
          [...labels.values()].sort((a, b) => a.localeCompare(b))
        )
        const def = nextTiers.find((t) => t.isGlobalDefault)
        setDefaultTierId(def?.id ?? "")
      })
      .catch((err: Error) => {
        if (!cancelled) toast.error(err.message)
      })
    return () => {
      cancelled = true
    }
  }, [quoteId])

  const isDesktop = useIsDesktop()

  if (!detail) {
    return (
      <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
        <QuotesTopBar current={{ label: "Loading…", className: "font-mono" }} />
        <QuoteDetailLayout
          main={
            <div className="flex h-full min-h-0 flex-col gap-4 overflow-y-auto p-6">
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-8 w-2/3" />
              <Skeleton className="h-40 w-full" />
            </div>
          }
          side={
            isDesktop ? (
              <div className="flex h-full min-h-0 flex-col gap-3 overflow-y-auto border-t p-4 lg:border-t-0 lg:border-l">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-8 w-full" />
                <Skeleton className="h-8 w-full" />
                <Skeleton className="h-8 w-full" />
              </div>
            ) : undefined
          }
        />
      </div>
    )
  }

  return (
    <QuoteDetailEditor
      key={`${detail.quote.id}-${detail.quote.updatedAt}`}
      quoteId={quoteId}
      detail={detail}
      events={events}
      bookings={bookings}
      tiers={tiers}
      owners={owners}
      customerOptions={customerOptions}
      labelSuggestions={labelSuggestions}
      defaultTierId={defaultTierId}
      actionPending={actionPending}
      setActionPending={setActionPending}
      onDetail={setDetail}
      onEvents={setEvents}
      onBookings={setBookings}
      onNavigate={navigate}
    />
  )
}

function QuoteDetailEditor({
  quoteId,
  detail,
  events,
  bookings,
  tiers,
  owners,
  customerOptions,
  labelSuggestions,
  defaultTierId,
  actionPending,
  setActionPending,
  onDetail,
  onEvents,
  onBookings,
  onNavigate,
}: {
  quoteId: string
  detail: QuoteDetail
  events: QuoteEvent[]
  bookings: BookingRequest[]
  tiers: PricingTier[]
  owners: QuoteOwnerOption[]
  customerOptions: Array<{ value: string; label: string }>
  labelSuggestions: string[]
  defaultTierId: string
  actionPending: boolean
  setActionPending: (pending: boolean) => void
  onDetail: (detail: QuoteDetail) => void
  onEvents: (events: QuoteEvent[]) => void
  onBookings: (bookings: BookingRequest[]) => void
  onNavigate: ReturnType<typeof useNavigate>
}) {
  const caps = quoteStatusCapabilities(detail.quote.status)
  const editable = caps.editable
  const sendable = caps.sendable
  const outcomeReady = caps.canSetOutcome
  const revisable = caps.revisable
  const bookable = caps.canCreateBooking
  const [formDefaults] = useState(() =>
    quoteDetailToFormValues(detail, defaultTierId)
  )
  const [selectedLaneKey, setSelectedLaneKey] = useState(
    () => formDefaults.lanes[0]?.key ?? ""
  )
  const [ownerUserId, setOwnerUserId] = useState<string | null>(
    detail.quote.ownerUserId ?? null
  )
  const [detailsOpen, setDetailsOpen] = useState(false)
  const isDesktop = useIsDesktop()

  const ownerName = useMemo(() => {
    if (!ownerUserId) return null
    return (
      owners.find((owner) => owner.id === ownerUserId)?.name.trim() ||
      ownerUserId
    )
  }, [ownerUserId, owners])

  const tierOptions = useMemo(
    () =>
      tiers.map((tier) => ({
        value: tier.id,
        label: `${tier.name}${tier.isGlobalDefault ? " (default)" : ""}`,
      })),
    [tiers]
  )

  const form = useForm({
    defaultValues: formDefaults,
    validators: {
      onSubmit: quoteDraftFormSchema,
    },
    onSubmit: async ({ value }) => {
      try {
        const next = await saveQuote(quoteId, buildSavePayload(detail, value))
        onDetail(next)
        toast.success("Quote saved")
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "Could not save quote")
      }
    },
  })

  const busy = actionPending

  function updateField<K extends keyof QuoteDraftFormValues>(
    key: K,
    value: QuoteDraftFormValues[K],
  ) {
    // TanStack Form's setFieldValue correlates DeepKeys with Updater via a
    // single generic; TS can't keep that correlation when K is a parameter.
    form.setFieldValue(key as never, value as never)
  }

  function updateLane(next: LaneDraftValues) {
    const current = form.state.values.lanes
    form.setFieldValue(
      "lanes",
      current.map((lane) => (lane.key === next.key ? next : lane))
    )
  }

  function addLane() {
    const lane = createEmptyLane("fcl")
    form.setFieldValue("lanes", [...form.state.values.lanes, lane])
    setSelectedLaneKey(lane.key)
  }

  function copyLane(key: string) {
    const current = form.state.values.lanes
    const index = current.findIndex((lane) => lane.key === key)
    const source = current[index]
    if (!source || index < 0) return
    const clone: LaneDraftValues = {
      ...structuredClone(source),
      key: crypto.randomUUID(),
      cargos: source.cargos.map((cargo) => ({
        ...cargo,
        id: crypto.randomUUID(),
      })),
    }
    const next = [
      ...current.slice(0, index + 1),
      clone,
      ...current.slice(index + 1),
    ]
    form.setFieldValue("lanes", next)
    setSelectedLaneKey(clone.key)
  }

  function removeLane(key: string) {
    const current = form.state.values.lanes
    if (current.length <= 1) return
    const index = current.findIndex((lane) => lane.key === key)
    if (index < 0) return
    const next = current.filter((lane) => lane.key !== key)
    form.setFieldValue("lanes", next)
    if (selectedLaneKey === key) {
      const fallback = next[Math.min(index, next.length - 1)]
      setSelectedLaneKey(fallback?.key ?? "")
    }
  }

  async function handleStatusChange(status: QuoteStatus) {
    const previous = detail.quote.status
    onDetail({
      ...detail,
      quote: { ...detail.quote, status },
    })
    try {
      const next = await updateQuoteStatus(quoteId, status)
      onDetail(next)
      toast.success(`Marked ${formatQuoteStatusLabel(status)}`)
    } catch (err) {
      onDetail({
        ...detail,
        quote: { ...detail.quote, status: previous },
      })
      toast.error(err instanceof Error ? err.message : "Failed to update status")
      throw err
    }
  }

  async function handleOwnerChange(nextOwnerId: string | null) {
    const previous = ownerUserId
    const nextName =
      nextOwnerId == null
        ? null
        : owners.find((owner) => owner.id === nextOwnerId)?.name.trim() ||
          nextOwnerId
    setOwnerUserId(nextOwnerId)
    try {
      await updateQuoteOwner(quoteId, nextOwnerId)
      onDetail({
        ...detail,
        quote: { ...detail.quote, ownerUserId: nextOwnerId },
      })
      toast.success(
        nextOwnerId == null
          ? "Owner cleared"
          : `Assigned to ${nextName ?? "owner"}`
      )
    } catch (err) {
      setOwnerUserId(previous)
      toast.error(err instanceof Error ? err.message : "Failed to update owner")
      throw err
    }
  }

  const selectedLaneDetail =
    detail.lanes.find((lane) => lane.id === selectedLaneKey) ??
    detail.lanes[0] ??
    null

  const chargeRows = (
    selectedLaneDetail
      ? selectedLaneDetail.legs.flatMap((leg) => leg.chargeLines)
      : detail.lanes.flatMap((lane) =>
          lane.legs.flatMap((leg) => leg.chargeLines)
        )
  )

  const propertiesPanel = (
    <form.Subscribe
      selector={(state) =>
        [
          state.values.customerName,
          state.values.validFrom,
          state.values.validTo,
          state.values.incoterm,
          state.values.direction,
          state.values.displayCurrency,
          state.values.frequency,
          state.values.pricingTierId,
          state.values.labels,
        ] as const
      }
    >
      {([
        customerName,
        validFrom,
        validTo,
        incoterm,
        direction,
        displayCurrency,
        frequency,
        pricingTierId,
        labels,
      ]) => (
        <QuotePropertiesPanel
          disabled={!editable || busy}
          variant={isDesktop ? "rail" : "sheet"}
          className={isDesktop ? undefined : "border-0 bg-transparent"}
          status={detail.quote.status}
          ownerUserId={ownerUserId}
          ownerName={ownerName}
          owners={owners}
          customerOptions={customerOptions}
          labelSuggestions={labelSuggestions}
          sellTotal={detail.quote.totalSellAmount}
          buyTotal={detail.quote.totalBuyAmount}
          displayCurrency={detail.quote.displayCurrency}
          events={events}
          bookings={bookings}
          supersedesQuoteId={detail.quote.supersedesQuoteId}
          values={{
            customerName,
            validFrom,
            validTo,
            incoterm,
            direction,
            displayCurrency,
            frequency,
            pricingTierId,
            labels,
          }}
          tierOptions={tierOptions}
          appliedTierName={detail.quote.pricingTierNameSnapshot}
          onChange={updateField}
          onStatusChange={handleStatusChange}
          onOwnerChange={handleOwnerChange}
        />
      )}
    </form.Subscribe>
  )

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
      <QuotesTopBar
        current={{ label: detail.quote.shortId, className: "font-mono" }}
        trailing={
          !isDesktop ? (
            <Button
              type="button"
              size="icon-sm"
              variant="ghost"
              aria-label="Open details"
              aria-expanded={detailsOpen}
              onClick={() => setDetailsOpen(true)}
            >
              <TrayIcon className="size-4" />
            </Button>
          ) : undefined
        }
      />
      <QuoteDetailLayout
        main={
          <div className="flex h-full min-h-0 min-w-0 flex-col overflow-hidden">
            <div className="flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto p-6">
              <form.Subscribe selector={(state) => state.values.lanes}>
                {(allLanes) => (
                  <LaneTabs
                    lanes={allLanes}
                    selectedKey={selectedLaneKey}
                    disabled={!editable || busy}
                    onSelectLane={setSelectedLaneKey}
                    onAddLane={addLane}
                    onRemoveLane={removeLane}
                    onCopyLane={copyLane}
                  >
                    {(lane) => (
                      <LanePanel
                        key={lane.key}
                        lane={lane}
                        disabled={!editable || busy}
                        onChange={updateLane}
                      />
                    )}
                  </LaneTabs>
                )}
              </form.Subscribe>

              <form.Subscribe
                selector={(state) => {
                  const lane =
                    state.values.lanes.find(
                      (item) => item.key === selectedLaneKey
                    ) ?? state.values.lanes[0]
                  const equipmentTypes = [
                    ...new Set(
                      (lane?.containers ?? [])
                        .map((container) => container.containerType.trim())
                        .filter(Boolean)
                    ),
                  ]
                  return {
                    serviceMode: lane?.primaryServiceType ?? "fcl",
                    equipmentTypes,
                  }
                }}
              >
                {({ serviceMode, equipmentTypes }) => (
                  <RateOptionsSection
                    lines={chargeRows}
                    currency={detail.quote.displayCurrency}
                    serviceMode={serviceMode}
                    equipmentTypes={equipmentTypes}
                    origin={
                      selectedLaneDetail?.originName ??
                      selectedLaneDetail?.originCode ??
                      null
                    }
                    destination={
                      selectedLaneDetail?.destinationName ??
                      selectedLaneDetail?.destinationCode ??
                      null
                    }
                    carrierName={
                      selectedLaneDetail?.legs[0]?.carrierNameSnapshot ?? null
                    }
                    disabled={!editable || busy}
                  />
                )}
              </form.Subscribe>
            </div>

            <form
              className="flex shrink-0 flex-wrap items-center gap-2 border-t bg-background px-4 py-2.5"
              onSubmit={(event) => {
                event.preventDefault()
                event.stopPropagation()
                if (!editable) return
                void form.handleSubmit()
              }}
            >
              {!isDesktop ? (
                <span className="mr-auto min-w-0 truncate text-xs tabular-nums text-muted-foreground">
                  Sell{" "}
                  {formatMoney(
                    parseNumeric(detail.quote.totalSellAmount),
                    detail.quote.displayCurrency,
                  )}{" "}
                  · Buy{" "}
                  {formatMoney(
                    parseNumeric(detail.quote.totalBuyAmount),
                    detail.quote.displayCurrency,
                  )}
                </span>
              ) : null}
              <div className="ml-auto flex flex-wrap items-center justify-end gap-2">
              {editable ? (
                <form.Subscribe selector={(state) => state.isSubmitting}>
                  {(isSubmitting) => (
                    <Button
                      type="submit"
                      size="sm"
                      disabled={busy || isSubmitting}
                    >
                      {isSubmitting ? "Saving…" : "Save draft"}
                    </Button>
                  )}
                </form.Subscribe>
              ) : null}

              {editable ? (
                <form.Subscribe
                  selector={(state) =>
                    [state.values.pricingTierId, state.isSubmitting] as const
                  }
                >
                  {([pricingTierId, isSubmitting]) => (
                    <Button
                      type="button"
                      size="sm"
                      variant="secondary"
                      disabled={busy || isSubmitting}
                      onClick={() => {
                        setActionPending(true)
                        void applyPricingTier(quoteId, pricingTierId || null)
                          .then((next) => {
                            onDetail(next)
                            toast.success("Pricing tier applied")
                          })
                          .catch((err: Error) => toast.error(err.message))
                          .finally(() => setActionPending(false))
                      }}
                    >
                      Apply tier
                    </Button>
                  )}
                </form.Subscribe>
              ) : null}

              {editable ? (
                <form.Subscribe
                  selector={(state) => {
                    const lane =
                      state.values.lanes.find(
                        (item) => item.key === selectedLaneKey
                      ) ?? state.values.lanes[0]
                    return [
                      lane?.origin,
                      lane?.destination,
                      state.isSubmitting,
                    ] as const
                  }}
                >
                  {([origin, destination, isSubmitting]) => (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={busy || isSubmitting}
                      onClick={() => {
                        setActionPending(true)
                        void searchRates({
                          origin: origin || undefined,
                          destination: destination || undefined,
                        })
                          .then(async (items) => {
                            const hit = items[0] ?? (await searchRates())[0]
                            if (!hit) {
                              throw new Error("No rates matched this lane")
                            }
                            return applyOffer(quoteId, hit)
                          })
                          .then((next) => {
                            onDetail(next)
                            toast.success("Rate offer applied")
                          })
                          .catch((err: Error) => toast.error(err.message))
                          .finally(() => setActionPending(false))
                      }}
                    >
                      Search rates
                    </Button>
                  )}
                </form.Subscribe>
              ) : null}

              {outcomeReady ? (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={busy}
                  onClick={() => {
                    setActionPending(true)
                    void exportQuotePdf(quoteId)
                      .then((result) => {
                        toast.success(
                          result.jobId
                            ? `PDF queued (${result.jobId})`
                            : `PDF ready at ${result.storageKey}`
                        )
                      })
                      .catch((err: Error) => toast.error(err.message))
                      .finally(() => setActionPending(false))
                  }}
                >
                  Export PDF
                </Button>
              ) : null}

              {sendable ? (
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  disabled={busy}
                  onClick={() => {
                    setActionPending(true)
                    void sendQuote(quoteId)
                      .then((next) => {
                        onDetail(next)
                        toast.success("Quote sent")
                      })
                      .catch((err: Error) => toast.error(err.message))
                      .finally(() => setActionPending(false))
                  }}
                >
                  Send
                </Button>
              ) : null}

              {outcomeReady
                ? (["won", "loss", "expired"] as const).map((status) => (
                    <Button
                      key={status}
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={busy}
                      onClick={() => {
                        setActionPending(true)
                        void setQuoteOutcome(quoteId, status)
                          .then((next) => {
                            onDetail(next)
                            toast.success(
                              `Marked ${formatQuoteStatusLabel(status)}`
                            )
                            return listQuoteEvents(quoteId)
                          })
                          .then(onEvents)
                          .catch((err: Error) => toast.error(err.message))
                          .finally(() => setActionPending(false))
                      }}
                    >
                      Mark {formatQuoteStatusLabel(status)}
                    </Button>
                  ))
                : null}

              {revisable ? (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={busy}
                  onClick={() => {
                    setActionPending(true)
                    void reviseQuote(quoteId)
                      .then((next) => {
                        toast.success(
                          `Revision ${next.quote.shortId} created`
                        )
                        void onNavigate({
                          to: "/$quoteId",
                          params: { quoteId: next.quote.id },
                        })
                      })
                      .catch((err: Error) => toast.error(err.message))
                      .finally(() => setActionPending(false))
                  }}
                >
                  Revise
                </Button>
              ) : null}

              {bookable ? (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={busy}
                  onClick={() => {
                    setActionPending(true)
                    void createBookingRequest(quoteId, { channel: "manual" })
                      .then(() => {
                        toast.success("Booking request created")
                        return Promise.all([
                          listBookingRequests(quoteId),
                          listQuoteEvents(quoteId),
                        ])
                      })
                      .then(([nextBookings, nextEvents]) => {
                        onBookings(nextBookings)
                        onEvents(nextEvents)
                      })
                      .catch((err: Error) => toast.error(err.message))
                      .finally(() => setActionPending(false))
                  }}
                >
                  Request booking
                </Button>
              ) : null}
              </div>
            </form>
          </div>
        }
        side={isDesktop ? propertiesPanel : undefined}
      />

      {!isDesktop ? (
        <Sheet open={detailsOpen} onOpenChange={setDetailsOpen}>
          <SheetContent
            side="bottom"
            className="flex !h-[70vh] max-h-[70vh] flex-col gap-0 overflow-hidden p-0"
            showCloseButton
          >
            <SheetHeader className="shrink-0 border-b pr-12">
              <SheetTitle>Details</SheetTitle>
              <SheetDescription>
                Properties, labels, totals, and activity for this quote.
              </SheetDescription>
            </SheetHeader>
            <div className="min-h-0 flex-1 overflow-hidden">
              {propertiesPanel}
            </div>
          </SheetContent>
        </Sheet>
      ) : null}
    </div>
  )
}
