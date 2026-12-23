import { useStore } from "@tanstack/react-form"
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
import type { FxRateTable } from "@workspace/fx"
import { useCallback, useMemo, useRef, useState } from "react"

import {
  QuoteDetailLayout,
  useIsDesktop,
} from "@/components/detail/quote-detail-layout"
import { QuotePropertiesPanel } from "@/components/detail/quote-properties-panel"
import { QuoteUnsavedGuard } from "@/components/detail/quote-unsaved-guard"
import { QuoteTopBarActions } from "@/components/detail/quote-topbar-actions"
import { QuotesTopBar } from "@/components/detail/quotes-topbar"
import { LanePanel } from "@/components/lanes/lane-panel"
import { LaneTabs } from "@/components/lanes/lane-tabs"
import { RateOptionsSection } from "@/components/rates/rate-options-section"
import type { QuoteOwnerOption } from "@/components/shared/quote-owner-select"
import { useQuoteDetailMutations } from "@/hooks/use-quote-detail-mutations"
import { useQuoteFx } from "@/hooks/use-quote-fx"
import { useQuoteDraftForm } from "@/hooks/use-quote-draft-form"
import { useSelectedLane } from "@/hooks/use-selected-lane"
import { useQuoteSpotSwitch } from "@/hooks/use-quote-spot-switch"
import { useHasStatusBar } from "@/hooks/use-spot-rates"
import {
  rateLaneSaveFromSnapshot,
  type RateDraftSnapshot,
  type RateLaneSave,
} from "@/lib/quote-rate-save"
import { primaryLeg } from "@/lib/quote-legs"
import { withQuoteRates } from "@/lib/quote-save-rates"
import { spotBlockedReason } from "@/lib/spot-rate-search"
import type {
  PricingTier,
  QuoteDetail,
  QuoteEvent,
} from "@/lib/quotes-api.types"

export function QuoteDetailEditor({
  quoteId,
  detail,
  events,
  tiers,
  owners,
  customerOptions,
  labelSuggestions,
  defaultTierId,
}: {
  quoteId: string
  detail: QuoteDetail
  events: QuoteEvent[]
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
  const fxTableRef = useRef<FxRateTable | null>(null)
  const getRateSaves = useCallback(() => {
    const saves: Record<string, RateLaneSave> = {}
    for (const [laneKey, snapshot] of Object.entries(
      rateSnapshotsRef.current
    )) {
      if (!dirtyRateLanesRef.current.has(laneKey)) continue
      const fx = fxTableRef.current
      if (!fx) continue
      const save = rateLaneSaveFromSnapshot(snapshot, fx)
      if (save) saves[laneKey] = save
    }
    return saves
  }, [])
  const { form, formDefaults } = useQuoteDraftForm(
    detail,
    defaultTierId,
    async (payload) => {
      await mutations.save.mutateAsync(
        withQuoteRates(payload, fxTableRef.current)
      )
    },
    getRateSaves
  )
  const currency = useStore(form.store, (state) => state.values.displayCurrency)
  const fx = useQuoteFx(currency, detail.quote.fxRates)
  fxTableRef.current = fx.table
  const {
    selectedLaneKey,
    setSelectedLaneKey,
    addLane,
    copyLane,
    removeLane,
    updateLane,
  } = useSelectedLane(form, formDefaults.lanes[0]?.key ?? "")
  const [detailsOpen, setDetailsOpen] = useState(false)
  const hasStatusBar = useHasStatusBar()
  const currentLane = () => {
    const { lanes } = form.state.values
    return lanes.find((item) => item.key === selectedLaneKey) ?? lanes[0]
  }
  const selectedLane = useStore(form.store, (state) => {
    const { lanes } = state.values
    return lanes.find((item) => item.key === selectedLaneKey) ?? lanes[0]
  })
  const spotBlocked = spotBlockedReason(selectedLane)
  const { on: spotRates, setOn: setSpotRates } = useQuoteSpotSwitch({
    quote: { id: quoteId, label: detail.quote.shortId },
    blocked: spotBlocked,
    lane: selectedLane,
    currentLane,
  })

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
      supersedesQuoteId={detail.quote.supersedesQuoteId}
      form={form}
      tierOptions={tierOptions}
      appliedTierName={detail.quote.pricingTierNameSnapshot}
      onStatusChange={(status: QuoteStatus) =>
        mutations.status.mutateAsync(status)
      }
      onOwnerChange={(nextOwnerId) => mutations.owner.mutateAsync(nextOwnerId)}
    />
  )

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
      <form.Subscribe selector={(state) => state.isDirty}>
        {(isDirty) => (
          <QuoteUnsavedGuard isDirty={isDirty || rateDirty || fx.updated} />
        )}
      </form.Subscribe>
      <QuotesTopBar
        current={{ label: detail.quote.shortId, className: "font-mono" }}
        trailing={
          <QuoteTopBarActions
            quoteId={quoteId}
            spotSwitch={
              hasStatusBar
                ? undefined
                : { on: spotRates, onChange: setSpotRates }
            }
            detailsOpen={detailsOpen}
            onOpenDetails={isDesktop ? undefined : () => setDetailsOpen(true)}
          />
        }
      />
      <QuoteDetailLayout
        main={
          <div className="flex h-full min-h-0 min-w-0 flex-col overflow-hidden">
            <div className="flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto p-4 md:p-6">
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
                    containers: lane?.containers ?? [],
                    route: {
                      origin: lane?.origin?.trim() || null,
                      destination: lane?.destination?.trim() || null,
                      originVia: lane?.originVia?.trim() || null,
                      destinationVia: lane?.destinationVia?.trim() || null,
                    },
                  }
                }}
              >
                {({ equipmentTypes, ...lane }) => (
                  <RateOptionsSection
                    key={selectedLaneKey}
                    quoteId={quoteId}
                    quoteLabel={detail.quote.shortId}
                    lines={chargeRows}
                    legs={selectedLaneDetail?.legs ?? null}
                    currency={fx.table.base}
                    fx={fx}
                    serviceMode={lane.serviceMode}
                    equipmentTypes={equipmentTypes}
                    containers={lane.containers}
                    route={lane.route}
                    carrierName={selectedLeg?.carrierNameSnapshot ?? null}
                    transitDaysMin={selectedLeg?.transitDaysMin ?? null}
                    transitDaysMax={selectedLeg?.transitDaysMax ?? null}
                    initialSnapshot={
                      rateSnapshotsRef.current[selectedLaneKey] ?? null
                    }
                    disabled={!editable}
                    spotRates={spotRates}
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
                <span className="mr-auto flex min-w-0 gap-4 text-sm text-muted-foreground tabular-nums">
                  <span className="truncate">
                    Sell{" "}
                    {formatMoney(
                      parseNumeric(detail.quote.totalSellAmount),
                      detail.quote.displayCurrency
                    )}
                  </span>
                  <span className="truncate">
                    Buy{" "}
                    {formatMoney(
                      parseNumeric(detail.quote.totalBuyAmount),
                      detail.quote.displayCurrency
                    )}
                  </span>
                </span>
              ) : null}
              <div className="ml-auto flex flex-wrap items-center justify-end gap-2">
                {editable ? (
                  <form.Subscribe selector={(state) => state.isSubmitting}>
                    {(isSubmitting) => (
                      <Button type="submit" size="sm" disabled={isSubmitting}>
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
