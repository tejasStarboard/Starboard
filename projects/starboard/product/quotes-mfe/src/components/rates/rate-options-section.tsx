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
import { useEffect, useState } from "react"

import { AddAirChargeDialog } from "@/components/rates/add-air-charge-dialog"
import {
  AddChargeDialog,
  type AddChargeDraft,
} from "@/components/rates/add-charge-dialog"
import { AddLclChargeDialog } from "@/components/rates/add-lcl-charge-dialog"
import { ChargeGroupRows } from "@/components/rates/charge-group-rows"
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
import { useRateOptionsState } from "@/hooks/use-rate-options-state"
import type { AppliedRateOption } from "@/lib/crm-accounts-api"
import {
  serializeRateDraft,
  type RateDraftSnapshot,
} from "@/lib/quote-rate-save"
import type { ChargeLine, Leg } from "@/lib/quotes-api"
import type { QuoteListMode } from "@workspace/quotes"

type RateOptionsSectionProps = {
  lines: ChargeLine[]
  legs?: Leg[] | null
  currency: string
  serviceMode?: QuoteListMode | null
  equipmentTypes?: readonly string[]
  quoteId?: string
  origin?: string | null
  destination?: string | null
  carrierName?: string | null
  transitDaysMin?: number | null
  transitDaysMax?: number | null
  initialSnapshot?: RateDraftSnapshot | null
  disabled?: boolean
  onSnapshotChange?: (snapshot: RateDraftSnapshot, isDirty: boolean) => void
}

export function RateOptionsSection({
  lines,
  legs = null,
  currency,
  serviceMode = "fcl",
  equipmentTypes = [],
  quoteId,
  origin = null,
  destination = null,
  carrierName = null,
  transitDaysMin = null,
  transitDaysMax = null,
  initialSnapshot = null,
  disabled = false,
  onSnapshotChange,
}: RateOptionsSectionProps) {
  const mode = serviceMode ?? "fcl"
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
  })

  const snapshotKey = serializeRateDraft(state.snapshot)
  useEffect(() => {
    onSnapshotChange?.(state.snapshot, state.isDirty)
  }, [onSnapshotChange, snapshotKey, state.isDirty, state.snapshot])
  const [rateSheetOpen, setRateSheetOpen] = useState(false)
  const [manualDialogOpen, setManualDialogOpen] = useState(false)
  const [addChargeOpen, setAddChargeOpen] = useState(false)
  const [editingLineKey, setEditingLineKey] = useState<string | null>(null)

  const active = state.active
  const editingLine =
    editingLineKey == null
      ? null
      : (active?.lines.find((line) => line.key === editingLineKey) ?? null)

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

  if (!active) return null

  return (
    <div className="flex flex-col gap-3">
      <h2 className="text-lg font-medium text-balance">Rate options</h2>

      <RateOptionTabs
        options={state.options}
        activeId={active.id}
        disabled={disabled}
        onSelect={state.setActiveId}
        onRemove={state.removeOption}
        onAddAlternative={() => setRateSheetOpen(true)}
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
                  colSpan={8}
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
            disabled={disabled}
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
          disabled={disabled}
          onTransitChange={(patch) => state.updateOption(active.id, patch)}
          onMarkupMode={state.setMarkupMode}
          onMarkupInput={(value) => {
            state.setMarkupManual(true)
            state.setMarkupInput(value)
          }}
        />
      </div>

      <RateSearchSheet
        open={rateSheetOpen}
        onOpenChange={setRateSheetOpen}
        origin={origin}
        destination={destination}
        onAdd={(selected: SelectedRateOffer[]) =>
          state.addOffersFromSheet(selected)
        }
      />

      <ManualRateDialog
        open={manualDialogOpen}
        onOpenChange={setManualDialogOpen}
        defaultCurrency={currency}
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

      {quoteId ? (
        <QuoteRateSourcing
          quoteId={quoteId}
          origin={origin}
          destination={destination}
          mode={mode}
          disabled={disabled}
          onApply={addSourcedOption}
        />
      ) : null}
    </div>
  )
}
