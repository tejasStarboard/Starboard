import { FilesIcon, TrayIcon } from "@phosphor-icons/react"
import type { ColumnVisibilityState } from "@tanstack/react-table"
import { Link } from "@tanstack/react-router"
import {
  CONTRACT_LANE_PAGE_SIZE,
  pageIndexForLane,
  readFreightRateContractDetails,
  type CatalogItemRecord,
  type ContractLaneSort,
  type ContractLaneSortDir,
} from "@workspace/contract"
import { Button } from "@workspace/ui/components/button"
import {
  ButtonGroup,
  ButtonGroupSeparator,
} from "@workspace/ui/components/button-group"
import { RemoteTopBar } from "@workspace/ui/components/remote-top-bar"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@workspace/ui/components/sheet"
import { useEffect, useMemo, useState, type ReactNode } from "react"

import {
  ContractDetailLayout,
  useIsDesktop,
} from "@/components/editor/contract-detail-layout"
import { ContractIdentityStrip } from "@/components/editor/contract-identity-strip"
import { ContractLaneDialog } from "@/components/editor/contract-lane-dialog"
import { ContractLanePagination } from "@/components/editor/contract-lane-pagination"
import {
  ContractLaneToolbar,
  LANE_TABLE_COLUMNS,
  type LaneTableColumnId,
} from "@/components/editor/contract-lane-toolbar"
import { ContractPropertiesPanel } from "@/components/editor/contract-properties-panel"
import { ContractRatesTable } from "@/components/editor/contract-rates-table"
import { useContractLanes } from "@/hooks/use-contract-lanes"
import {
  useContractEditor,
  useContractQuery,
} from "@/hooks/use-contract-editor"

const DEFAULT_COLUMN_VISIBILITY: ColumnVisibilityState = Object.fromEntries(
  LANE_TABLE_COLUMNS.map((column) => [column.id, true])
)

export function ContractEditor({ contractId }: { contractId: string }) {
  const contractQuery = useContractQuery(contractId)

  if (contractQuery.isLoading) {
    return (
      <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
        <ContractEditorTopBar name="" />
        <p className="p-4 text-xs text-muted-foreground md:p-6">
          Loading contract…
        </p>
      </div>
    )
  }

  if (!contractQuery.data) {
    return (
      <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
        <ContractEditorTopBar name="" />
        <p className="p-4 text-xs text-muted-foreground md:p-6">
          Contract not found.
        </p>
      </div>
    )
  }

  return (
    <ContractEditorScreen
      key={`${contractQuery.data.id}:${contractQuery.data.updatedAt}`}
      contract={contractQuery.data}
    />
  )
}

function ContractEditorTopBar({
  name,
  trailing,
}: {
  name: string
  trailing?: ReactNode
}) {
  return (
    <RemoteTopBar
      icon={<FilesIcon />}
      rootLabel="Contracts"
      rootLink={<Link to="/" />}
      current={{ label: name || "Contract" }}
      trailing={trailing}
    />
  )
}

function ContractEditorScreen({ contract }: { contract: CatalogItemRecord }) {
  const editor = useContractEditor(contract)
  const isDesktop = useIsDesktop()
  const [propertiesOpen, setPropertiesOpen] = useState(false)
  const [pageIndex, setPageIndex] = useState(0)
  const [pageSize, setPageSize] = useState(CONTRACT_LANE_PAGE_SIZE)
  const [sort, setSort] = useState<ContractLaneSort | null>(null)
  const [dir, setDir] = useState<ContractLaneSortDir>("asc")
  const [columnVisibility, setColumnVisibility] =
    useState<ColumnVisibilityState>(DEFAULT_COLUMN_VISIBILITY)
  const [checkedRateIds, setCheckedRateIds] = useState<Set<string>>(
    () => new Set()
  )
  const [inspectorOpen, setInspectorOpen] = useState(false)
  const [inspectorEditing, setInspectorEditing] = useState(false)

  const savedRates = useMemo(
    () => readFreightRateContractDetails(contract.details).rates,
    [contract.details]
  )
  const dirty =
    JSON.stringify(editor.details.rates) !== JSON.stringify(savedRates)
  const lanes = useContractLanes({
    contractId: contract.id,
    localRates: editor.details.rates,
    dirty,
    pageIndex,
    pageSize,
    sort,
    dir,
  })
  const pageCount = Math.max(1, Math.ceil(lanes.total / pageSize))

  useEffect(() => {
    if (pageIndex > pageCount - 1) setPageIndex(pageCount - 1)
  }, [pageCount, pageIndex])

  const selectableRateIds = useMemo(
    () => editor.details.rates.map((rate) => rate.id),
    [editor.details.rates]
  )

  const propertiesPanel = (
    <ContractPropertiesPanel
      variant={isDesktop ? "rail" : "sheet"}
      muted={!editor.isActive}
      name={editor.name}
      status={editor.status}
      validFrom={editor.validFrom}
      validTo={editor.validTo}
      details={editor.details}
      onName={editor.setName}
      onStatus={editor.setStatus}
      onValidFrom={editor.setValidFrom}
      onValidTo={editor.setValidTo}
      onDetails={editor.patchDetails}
    />
  )

  function addLane() {
    const next = editor.addLane()
    setPageIndex(
      pageIndexForLane([...editor.details.rates, next], next.id, {
        limit: pageSize,
        sort: sort ?? undefined,
        dir,
      })
    )
    setInspectorEditing(true)
    setInspectorOpen(true)
  }

  function openLane(rateId: string) {
    editor.setSelectedRateId(rateId)
    setInspectorEditing(false)
    setInspectorOpen(true)
  }

  const checkedRates = editor.details.rates.filter((rate) =>
    checkedRateIds.has(rate.id)
  )
  const allCheckedInactive =
    checkedRates.length > 0 && checkedRates.every((rate) => !rate.isActive)

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
      <ContractEditorTopBar
        name={editor.name}
        trailing={
          <div className="flex gap-2">
            {!isDesktop ? (
              <Button
                type="button"
                size="icon-sm"
                variant="ghost"
                aria-label="Open properties"
                aria-expanded={propertiesOpen}
                onClick={() => setPropertiesOpen(true)}
              >
                <TrayIcon className="size-4" />
              </Button>
            ) : null}
            <Button size="sm" variant="outline" onClick={editor.goBack}>
              Back
            </Button>
            <Button
              size="sm"
              onClick={() => editor.save.mutate()}
              disabled={editor.save.isPending || !editor.name.trim()}
            >
              Save
            </Button>
          </div>
        }
      />
      <ContractDetailLayout
        main={
          <div className="flex h-full min-h-0 min-w-0 flex-col overflow-hidden">
            <div className="shrink-0 px-4 pt-4 md:px-6 md:pt-6">
              <ContractIdentityStrip
                name={editor.name}
                status={editor.status}
                isActive={editor.isActive}
                validFrom={editor.validFrom}
                validTo={editor.validTo}
                details={editor.details}
                onActive={editor.setIsActive}
              />
            </div>
            <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 px-4 py-3 md:px-6">
              <div className="flex min-w-0 flex-wrap items-center gap-2">
                <h2 className="font-heading text-sm">Rates</h2>
                {checkedRateIds.size > 0 ? (
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-xs text-muted-foreground">
                      {checkedRateIds.size} selected
                    </p>
                    <ButtonGroup aria-label="Selected lane actions">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          editor.setRatesActive(
                            [...checkedRateIds],
                            allCheckedInactive
                          )
                        }}
                      >
                        {allCheckedInactive ? "Activate" : "Deactivate"}
                      </Button>
                      <ButtonGroupSeparator />
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          if (
                            editor.selectedRateId &&
                            checkedRateIds.has(editor.selectedRateId)
                          ) {
                            setInspectorOpen(false)
                          }
                          editor.deleteRates([...checkedRateIds])
                          setCheckedRateIds(new Set())
                        }}
                      >
                        Remove
                      </Button>
                    </ButtonGroup>
                  </div>
                ) : null}
              </div>
              <ContractLaneToolbar
                columnVisibility={columnVisibility}
                sort={sort}
                dir={dir}
                onAddLane={addLane}
                onColumnVisibility={(columnId: LaneTableColumnId, visible) => {
                  setColumnVisibility((current) => ({
                    ...current,
                    [columnId]: visible,
                  }))
                }}
                onSort={(next) => {
                  setSort(next)
                  setPageIndex(0)
                }}
                onDir={(next) => {
                  setDir(next)
                  setPageIndex(0)
                }}
              />
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto px-4 md:px-6">
              {lanes.isLoading ? (
                <p className="text-xs text-muted-foreground">Loading lanes…</p>
              ) : (
                <div className="shrink-0">
                  <ContractRatesTable
                    rates={lanes.items}
                    currency={editor.details.currency}
                    contractActive={editor.isActive}
                    selectedRateId={editor.selectedRateId}
                    selectedRateIds={checkedRateIds}
                    selectableRateIds={selectableRateIds}
                    columnVisibility={columnVisibility}
                    onColumnVisibilityChange={setColumnVisibility}
                    onSelect={openLane}
                    onToggleRate={(rateId, selected) => {
                      setCheckedRateIds((current) => {
                        const next = new Set(current)
                        if (selected) next.add(rateId)
                        else next.delete(rateId)
                        return next
                      })
                    }}
                    onToggleAll={(selected) => {
                      setCheckedRateIds((current) => {
                        const next = new Set(current)
                        for (const rate of editor.details.rates) {
                          if (selected) next.add(rate.id)
                          else next.delete(rate.id)
                        }
                        return next
                      })
                    }}
                    onRemove={(rateId) => {
                      if (inspectorOpen && editor.selectedRateId === rateId) {
                        setInspectorOpen(false)
                      }
                      editor.deleteRate(rateId)
                      setCheckedRateIds((current) => {
                        const next = new Set(current)
                        next.delete(rateId)
                        return next
                      })
                    }}
                    onSetActive={editor.setRateActive}
                  />
                </div>
              )}
            </div>
            <div className="shrink-0 px-4 py-3 md:px-6">
              <ContractLanePagination
                total={lanes.total}
                pageIndex={pageIndex}
                pageSize={pageSize}
                onPageChange={setPageIndex}
                onPageSizeChange={(next) => {
                  setPageSize(next)
                  setPageIndex(0)
                }}
              />
            </div>
          </div>
        }
        side={isDesktop ? propertiesPanel : undefined}
      />
      <ContractLaneDialog
        open={inspectorOpen}
        rate={editor.selectedRate}
        currency={editor.details.currency}
        mode={editor.details.mode}
        contractActive={editor.isActive}
        startEditing={inspectorEditing}
        onOpenChange={(open) => {
          setInspectorOpen(open)
          if (!open) setInspectorEditing(false)
        }}
        onChange={editor.updateRate}
        onRemove={() => {
          if (!editor.selectedRate) return
          editor.deleteRate(editor.selectedRate.id)
          setInspectorOpen(false)
        }}
      />
      {!isDesktop ? (
        <Sheet open={propertiesOpen} onOpenChange={setPropertiesOpen}>
          <SheetContent
            side="bottom"
            className="flex !h-[70vh] max-h-[70vh] flex-col gap-0 overflow-hidden p-0"
            showCloseButton
          >
            <SheetHeader className="shrink-0 border-b pr-12">
              <SheetTitle>Properties</SheetTitle>
              <SheetDescription>
                Identity, parties, terms, and validity for this contract.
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
