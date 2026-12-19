import {
  ClockCounterClockwiseIcon,
  FilePdfIcon,
  TrayIcon,
} from "@phosphor-icons/react"
import { Link } from "@tanstack/react-router"
import {
  formatMoney,
  parseNumeric,
  quoteStatusCapabilities,
  type QuoteStatus,
} from "@workspace/quotes"
import { Button } from "@workspace/ui/components/button"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@workspace/ui/components/sheet"
import { useCallback, useMemo, useRef, useState } from "react"

import {
  QuoteDetailLayout,
  useIsDesktop,
} from "@/components/detail/quote-detail-layout"
import { QuotePropertiesPanel } from "@/components/detail/quote-properties-panel"
import { QuoteUnsavedGuard } from "@/components/detail/quote-unsaved-guard"
import { QuotesTopBar } from "@/components/detail/quotes-topbar"
import { LanePanel } from "@/components/lanes/lane-panel"
import { LaneTabs } from "@/components/lanes/lane-tabs"
import { RateOptionsSection } from "@/components/rates/rate-options-section"
import type { QuoteOwnerOption } from "@/components/shared/quote-owner-select"
import { useQuoteDetailMutations } from "@/hooks/use-quote-detail-mutations"
import { useQuoteDraftForm } from "@/hooks/use-quote-draft-form"
import { useSelectedLane } from "@/hooks/use-selected-lane"
import {
  rateLaneSaveFromSnapshot,
  type RateDraftSnapshot,
  type RateLaneSave,
} from "@/lib/quote-rate-save"
import { primaryLeg } from "@/lib/quote-legs"
import type {
  BookingRequest,
  PricingTier,
  QuoteDetail,
  QuoteEvent,
} from "@/lib/quotes-api.types"

export function QuoteDetailEditor({
  quoteId,
  detail,
  events,
  bookings,
  tiers,
  owners,
  customerOptions,
  labelSuggestions,
  defaultTierId,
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
}) {
  const mutations = useQuoteDetailMutations(quoteId)
  const caps = quoteStatusCapabilities(detail.quote.status)
  const editable = caps.editable
  const rateSnapshotsRef = useRef<Record<string, RateDraftSnapshot>>({})
  const dirtyRateLanesRef = useRef(new Set<string>())
  const [rateDirty, setRateDirty] = useState(false)
  const getRateSaves = useCallback(() => {
    const saves: Record<string, RateLaneSave> = {}
    for (const [laneKey, snapshot] of Object.entries(rateSnapshotsRef.current)) {
      if (!dirtyRateLanesRef.current.has(laneKey)) continue
      const save = rateLaneSaveFromSnapshot(snapshot)
      if (save) saves[laneKey] = save
    }
    return saves
  }, [])
  const { form, formDefaults } = useQuoteDraftForm(
    detail,
    defaultTierId,
    async (payload) => {
      await mutations.save.mutateAsync(payload)
    },
    getRateSaves
  )
  const {
    selectedLaneKey,
    setSelectedLaneKey,
    addLane,
    copyLane,
    removeLane,
    updateLane,
  } = useSelectedLane(form, formDefaults.lanes[0]?.key ?? "")
  const [detailsOpen, setDetailsOpen] = useState(false)
  const isDesktop = useIsDesktop()
  const ownerUserId = detail.quote.ownerUserId ?? null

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

  const selectedLaneDetail =
    detail.lanes.find((lane) => lane.id === selectedLaneKey) ??
    detail.lanes[0] ??
    null
  const selectedLeg = primaryLeg(selectedLaneDetail?.legs)
  const handleRateSnapshotChange = useCallback(
    (snapshot: RateDraftSnapshot, isDirty: boolean) => {
      rateSnapshotsRef.current[selectedLaneKey] = snapshot
      if (isDirty) dirtyRateLanesRef.current.add(selectedLaneKey)
      else dirtyRateLanesRef.current.delete(selectedLaneKey)
      setRateDirty(dirtyRateLanesRef.current.size > 0)
    },
    [selectedLaneKey]
  )

  const chargeRows = selectedLaneDetail
    ? selectedLaneDetail.legs
        .filter((leg) => !leg.isRateAlternative)
        .flatMap((leg) => leg.chargeLines)
    : detail.lanes.flatMap((lane) =>
        lane.legs
          .filter((leg) => !leg.isRateAlternative)
          .flatMap((leg) => leg.chargeLines)
      )

  const propertiesPanel = (
    <QuotePropertiesPanel
      disabled={!editable}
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
      form={form}
      tierOptions={tierOptions}
      appliedTierName={detail.quote.pricingTierNameSnapshot}
      onStatusChange={(status: QuoteStatus) =>
        mutations.status.mutateAsync(status)
      }
      onOwnerChange={(nextOwnerId) =>
        mutations.owner.mutateAsync(nextOwnerId)
      }
    />
  )

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
      <form.Subscribe selector={(state) => state.isDirty}>
        {(isDirty) => <QuoteUnsavedGuard isDirty={isDirty || rateDirty} />}
      </form.Subscribe>
      <QuotesTopBar
        current={{ label: detail.quote.shortId, className: "font-mono" }}
        trailing={
          <>
            <Button
              type="button"
              size="icon-sm"
              variant="ghost"
              aria-label="PDF preview"
              render={
                <Link
                  to="/$quoteId/preview"
                  params={{ quoteId }}
                  target="_blank"
                  rel="noopener noreferrer"
                />
              }
            >
              <FilePdfIcon className="size-4" />
            </Button>
            <Button
              type="button"
              size="icon-sm"
              variant="ghost"
              aria-label="Quote history"
              render={
                <Link
                  to="/$quoteId/history"
                  params={{ quoteId }}
                />
              }
            >
              <ClockCounterClockwiseIcon className="size-4" />
            </Button>
            {!isDesktop ? (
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
            ) : null}
          </>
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
                    disabled={!editable}
                    onSelectLane={setSelectedLaneKey}
                    onAddLane={addLane}
                    onRemoveLane={removeLane}
                    onCopyLane={copyLane}
                  >
                    {(lane) => (
                      <LanePanel
                        key={lane.key}
                        lane={lane}
                        form={form}
                        disabled={!editable}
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
                    key={selectedLaneKey}
                    lines={chargeRows}
                    legs={selectedLaneDetail?.legs ?? null}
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
                    carrierName={selectedLeg?.carrierNameSnapshot ?? null}
                    transitDaysMin={selectedLeg?.transitDaysMin ?? null}
                    transitDaysMax={selectedLeg?.transitDaysMax ?? null}
                    initialSnapshot={
                      rateSnapshotsRef.current[selectedLaneKey] ?? null
                    }
                    disabled={!editable}
                    onSnapshotChange={handleRateSnapshotChange}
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
                <span className="mr-auto min-w-0 truncate text-sm tabular-nums text-muted-foreground">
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
                      disabled={isSubmitting}
                    >
                      {isSubmitting ? "Saving…" : "Save"}
                    </Button>
                  )}
                </form.Subscribe>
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

