import { PlusIcon } from "@phosphor-icons/react"
import { Button } from "@workspace/ui/components/button"
import { Checkbox } from "@workspace/ui/components/checkbox"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@workspace/ui/components/table"
import { useEffect, useMemo, useState } from "react"

import { AddAirChargeDialog } from "@/components/rates/add-air-charge-dialog"
import {
  AddChargeDialog,
  type AddChargeDraft,
} from "@/components/rates/add-charge-dialog"
import { AddLclChargeDialog } from "@/components/rates/add-lcl-charge-dialog"
import { ChargeGroupRows } from "@/components/rates/charge-group-rows"
import { RateOptionsEmpty } from "@/components/rates/rate-options-empty"
import { RateOptionTabs } from "@/components/rates/rate-option-tabs"
import { RateOptionTotals } from "@/components/rates/rate-option-totals"
import {
  ManualRateDialog,
  type ManualRateDraft,
} from "@/components/rates/manual-rate-dialog"
import { draftFromLine } from "@/components/rates/rate-option-model"
import {
  RateSearchSheet,
  type SelectedRateOffer,
} from "@/components/rates/rate-search-sheet"
import { QuoteRateSourcing } from "@/components/rates/quote-rate-sourcing"
import type { QuoteFx } from "@/hooks/use-quote-fx"
import { useRateOptionsState } from "@/hooks/use-rate-options-state"
import { useSpotRates } from "@/hooks/use-spot-rates"
import type { AppliedRateOption } from "@/lib/crm-accounts-api"
import {
  serializeRateDraft,
  type RateDraftSnapshot,
} from "@/lib/quote-rate-save"
import { addedRateKeys } from "@/lib/rate-dedup-key"
import { spotRateOffer } from "@/lib/spot-rate-offers"
import {
  spotLaneOf,
  type QuoteLaneRoute,
  type SpotLane,
} from "@/lib/spot-rate-search"
import type { ChargeLine, Leg } from "@/lib/quotes-api"
import type { QuoteListMode } from "@workspace/quotes"

type RateOptionsSectionProps = {
  lines: ChargeLine[]
  legs?: Leg[] | null
  currency: string
  fx: QuoteFx
  serviceMode?: QuoteListMode | null
  equipmentTypes?: readonly string[]
  containers?: SpotLane["containers"]
  quoteId: string
  /** The quote's short id, shown beside its search in the status bar. */
  quoteLabel: string
  route?: QuoteLaneRoute
  carrierName?: string | null
  transitDaysMin?: number | null
  transitDaysMax?: number | null
  initialSnapshot?: RateDraftSnapshot | null
  disabled?: boolean
  /** The spot rates switch: list spot rates next to contracts. */
  spotRates?: boolean
  onSnapshotChange?: (snapshot: RateDraftSnapshot, isDirty: boolean) => void
}

export function RateOptionsSection({
  lines,
  legs = null,
  currency,
  fx,
  serviceMode = "fcl",
  equipmentTypes = [],
  containers = [],
  quoteId,
  quoteLabel,
  route = {
    origin: null,
    destination: null,
    originVia: null,
    destinationVia: null,
  },
  carrierName = null,
  transitDaysMin = null,
  transitDaysMax = null,
  initialSnapshot = null,
  disabled = false,
  spotRates = false,
  onSnapshotChange,
}: RateOptionsSectionProps) {
  const mode = serviceMode ?? "fcl"
  const { origin, destination } = route
  const state = useRateOptionsState({
    lines,
    legs,
    currency,
    origin,
    destination,
    carrierName,
    transitDaysMin,
    transitDaysMax,
    initialSnapshot,
    fx: fx.table,
  })

  const snapshotKey = serializeRateDraft(state.snapshot)
  useEffect(() => {
    onSnapshotChange?.(state.snapshot, state.isDirty)
  }, [onSnapshotChange, snapshotKey, state.isDirty, state.snapshot])
  const [rateSheetOpen, setRateSheetOpen] = useState(false)
  const spotLane = useMemo(
    () => spotLaneOf({ origin, destination, containers }),
    [containers, destination, origin]
  )
  const spot = useSpotRates({ id: quoteId, label: quoteLabel }, spotLane)
  const liveOffers = useMemo(
    () => spot.rates.map((rate) => spotRateOffer(rate, spotLane, fx.table)),
    [fx.table, spot.rates, spotLane]
  )
  const [manualDialogOpen, setManualDialogOpen] = useState(false)
  const [addChargeOpen, setAddChargeOpen] = useState(false)
  const [editingLineKey, setEditingLineKey] = useState<string | null>(null)

  const active = state.active
  const editingLine =
    editingLineKey == null
      ? null
      : (active?.lines.find((line) => line.key === editingLineKey) ?? null)

  function openRateSheet() {
    setRateSheetOpen(true)
    // Results already fetched for this lane are shown as they are.
    if (spotRates && mode === "fcl" && spot.status === "idle") {
      spot.search()
    }
  }

  function openAddCharge() {
    setEditingLineKey(null)
    setAddChargeOpen(true)
  }

  function openEditCharge(key: string) {
    if (mode !== "fcl") return
    setEditingLineKey(key)
    setAddChargeOpen(true)
  }

  function addChargeFromDialog(draft: AddChargeDraft) {
    state.addChargeFromDialog(draft, editingLineKey)
    setEditingLineKey(null)
  }

  function addManualFromDialog(draft: ManualRateDraft) {
    state.addManualFromDialog(draft)
  }

  function addSourcedOption(option: AppliedRateOption) {
    state.addSourcedOption(option)
  }

  // Rates are priced for a route, so nothing is added until it has both ends.
  const needsRoute = !origin || !destination

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-1">
        {needsRoute && !disabled ? (
          <p className="text-sm text-muted-foreground">
            Add an origin and destination to add rates.
          </p>
        ) : null}
      </div>

      {active ? (
        <>
          <RateOptionTabs
            options={state.options}
            activeId={active.id}
            disabled={disabled}
            addDisabled={needsRoute}
            onSelect={state.setActiveId}
            onRemove={state.removeOption}
            onAddAlternative={openRateSheet}
            onAddManual={() => setManualDialogOpen(true)}
          />

          <div className="overflow-x-auto border">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/30 hover:bg-muted/30">
                  <TableHead className="sticky left-0 z-10 w-10 bg-muted/30 px-2">
                    <div className="flex items-center justify-center">
                      <Checkbox
                        checked={state.allSelected}
                        indeterminate={state.someSelected}
                        disabled={disabled || state.allLineKeys.length === 0}
                        aria-label="Select all charge lines"
                        onCheckedChange={(checked) =>
                          state.toggleSelectAll(checked === true)
                        }
                      />
                    </div>
                  </TableHead>
                  <TableHead className="sticky left-10 z-10 min-w-40 bg-muted/30 md:min-w-48">
                    Description
                  </TableHead>
                  <TableHead>Container</TableHead>
                  <TableHead>Units</TableHead>
                  <TableHead>Currency</TableHead>
                  <TableHead>Unit Cost</TableHead>
                  <TableHead className="w-20">Qty</TableHead>
                  <TableHead className="text-right">Total Buy</TableHead>
                  <TableHead className="text-right">Total Sell</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {state.grouped.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={9}
                      className="py-8 text-center text-muted-foreground"
                    >
                      No charge lines on this rate option yet.
                    </TableCell>
                  </TableRow>
                ) : (
                  state.grouped.map((section) => {
                    const isCollapsed =
                      section.group != null && state.collapsed[section.group]
                    return (
                      <ChargeGroupRows
                        key={section.group ?? "ungrouped"}
                        group={section.group}
                        rows={section.rows}
                        allLines={active.lines}
                        fx={fx.table}
                        collapsed={Boolean(isCollapsed)}
                        disabled={disabled}
                        selectedKeys={state.selectedKeys}
                        onToggleGroup={() => {
                          if (!section.group) return
                          state.setCollapsed((prev) => ({
                            ...prev,
                            [section.group!]: !prev[section.group!],
                          }))
                        }}
                        onToggleSelect={state.toggleSelect}
                        onPatch={state.patchLine}
                        keysForAction={state.keysForAction}
                        onPatchLines={state.patchLines}
                        onDeleteLines={state.deleteLines}
                        onEditLine={openEditCharge}
                        editEnabled={mode === "fcl"}
                      />
                    )
                  })
                )}
              </TableBody>
            </Table>

            <div className="flex justify-center border-t py-2">
              <Button
                type="button"
                size="sm"
                variant="ghost"
                disabled={disabled || needsRoute}
                className="gap-1.5 text-muted-foreground"
                onClick={openAddCharge}
              >
                <PlusIcon className="size-3.5" />
                Add Charge
              </Button>
            </div>

            <RateOptionTotals
              option={active}
              currency={currency}
              totals={state.totals}
              markupMode={state.markupMode}
              markupDisplay={state.markupDisplay}
              totalSell={state.totalSellOverride}
              fx={fx}
              foreign={state.foreign}
              unrated={state.unrated}
              disabled={disabled}
              onTransitChange={(patch) => state.updateOption(active.id, patch)}
              onMarkupMode={state.setMarkupMode}
              onMarkupInput={(value) => {
                state.setMarkupManual(true)
                state.setMarkupInput(value)
              }}
            />
          </div>
        </>
      ) : (
        <RateOptionsEmpty
          disabled={disabled || needsRoute}
          onAddRate={openRateSheet}
          onAddManual={() => setManualDialogOpen(true)}
        />
      )}

      <RateSearchSheet
        open={rateSheetOpen}
        onOpenChange={setRateSheetOpen}
        route={route}
        fx={fx.table}
        spotRates={spotRates}
        addedKeys={addedRateKeys(state.options)}
        onAdd={(selected: SelectedRateOffer[]) =>
          state.addOffersFromSheet(selected)
        }
        live={
          mode === "fcl"
            ? {
                state: spot,
                offers: liveOffers,
                departsFrom: spot.departsFrom,
                onSearch: spot.search,
              }
            : undefined
        }
      />

      <ManualRateDialog
        open={manualDialogOpen}
        onOpenChange={setManualDialogOpen}
        defaultCurrency={currency}
        containers={containers}
        onAdd={addManualFromDialog}
      />

      {mode === "fcl" ? (
        <AddChargeDialog
          open={addChargeOpen}
          onOpenChange={(open) => {
            setAddChargeOpen(open)
            if (!open) setEditingLineKey(null)
          }}
          defaultCurrency={currency}
          equipmentOptions={equipmentTypes}
          initialDraft={editingLine ? draftFromLine(editingLine) : null}
          onAdd={addChargeFromDialog}
        />
      ) : null}
      {mode === "lcl" ? (
        <AddLclChargeDialog
          open={addChargeOpen}
          onOpenChange={(open) => {
            setAddChargeOpen(open)
            if (!open) setEditingLineKey(null)
          }}
        />
      ) : null}
      {mode === "air" ? (
        <AddAirChargeDialog
          open={addChargeOpen}
          onOpenChange={(open) => {
            setAddChargeOpen(open)
            if (!open) setEditingLineKey(null)
          }}
        />
      ) : null}

      <QuoteRateSourcing
        quoteId={quoteId}
        origin={origin}
        destination={destination}
        mode={mode}
        disabled={disabled || needsRoute}
        onApply={addSourcedOption}
      />
    </div>
  )
}
