import { DotsThreeIcon } from "@phosphor-icons/react"
import { createColumnHelper } from "@tanstack/react-table"
import type { ColumnVisibilityState, OnChangeFn } from "@tanstack/react-table"
import {
  freightCurrency,
  isFreightRateActive,
  type FreightContractRate,
} from "@workspace/contract"
import { Badge } from "@workspace/ui/components/badge"
import { Button } from "@workspace/ui/components/button"
import { Checkbox } from "@workspace/ui/components/checkbox"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@workspace/ui/components/dropdown-menu"
import { useMemo } from "react"

import { DataTable, type DataTableFeatures } from "@/components/data-table"
import { chargeSummary, routeLabel, transitLabel } from "@/lib/contract-rate"

export type ContractRateTableRow = {
  id: string
  rateId: string
  route: string
  equipmentType: string
  buyAmount: string
  currency: string
  calcMethod: string
  transit: string
  charges: string
  chargeExtra: number
  isActive: boolean
}

const columnHelper = createColumnHelper<
  DataTableFeatures,
  ContractRateTableRow
>()

export function contractRateTableRows(
  rates: FreightContractRate[],
  fallbackCurrency: string
): ContractRateTableRow[] {
  return rates.flatMap((rate) => {
    const equipment =
      rate.equipment.length > 0
        ? rate.equipment
        : [
            {
              equipmentType: "",
              currency: fallbackCurrency,
              buyAmount: "",
              calcMethod: "per_unit" as const,
            },
          ]
    return equipment.map((row, index) => {
      const charges = chargeSummary(rate, row.equipmentType)
      return {
        id: `${rate.id}:${row.equipmentType || index}`,
        rateId: rate.id,
        route: routeLabel(rate),
        equipmentType: row.equipmentType,
        buyAmount: row.buyAmount,
        currency: freightCurrency(row.currency, fallbackCurrency),
        calcMethod: row.calcMethod === "flat" ? "Flat" : "Per unit",
        transit: transitLabel(rate),
        charges: charges.label,
        chargeExtra: charges.extra,
        isActive: isFreightRateActive(rate),
      }
    })
  })
}

export function ContractRatesTable({
  rates,
  currency,
  contractActive,
  selectedRateId,
  selectedRateIds,
  selectableRateIds,
  columnVisibility,
  onColumnVisibilityChange,
  onSelect,
  onToggleRate,
  onToggleAll,
  onRemove,
  onSetActive,
}: {
  rates: FreightContractRate[]
  currency: string
  contractActive: boolean
  selectedRateId: string | null
  selectedRateIds: ReadonlySet<string>
  selectableRateIds: readonly string[]
  columnVisibility: ColumnVisibilityState
  onColumnVisibilityChange: OnChangeFn<ColumnVisibilityState>
  onSelect: (rateId: string) => void
  onToggleRate: (rateId: string, selected: boolean) => void
  onToggleAll: (selected: boolean) => void
  onRemove: (rateId: string) => void
  onSetActive: (rateId: string, isActive: boolean) => void
}) {
  const data = useMemo(
    () => contractRateTableRows(rates, currency),
    [rates, currency]
  )
  const selectedCount = selectableRateIds.filter((id) =>
    selectedRateIds.has(id)
  ).length
  const allSelected =
    selectableRateIds.length > 0 && selectedCount === selectableRateIds.length
  const someSelected = selectedCount > 0 && !allSelected

  const columns = useMemo(
    () =>
      columnHelper.columns([
        columnHelper.display({
          id: "select",
          enableHiding: false,
          header: () => (
            <Checkbox
              checked={allSelected}
              indeterminate={someSelected}
              aria-label="Select all lanes"
              onCheckedChange={(checked) => onToggleAll(checked === true)}
            />
          ),
          cell: ({ row }) => (
            <Checkbox
              checked={selectedRateIds.has(row.original.rateId)}
              aria-label={`Select ${row.original.route}`}
              onCheckedChange={(checked) =>
                onToggleRate(row.original.rateId, checked === true)
              }
            />
          ),
        }),
        columnHelper.accessor("route", {
          header: "Route",
          cell: ({ row }) => (
            <span className="flex min-w-0 items-center gap-2">
              <span className="font-medium">{row.original.route}</span>
              {row.original.isActive ? null : (
                <Badge variant="secondary">Inactive</Badge>
              )}
            </span>
          ),
        }),
        columnHelper.accessor("equipmentType", {
          header: "Equipment",
          cell: ({ row }) => (
            <span className="font-mono">
              {row.original.equipmentType || "—"}
            </span>
          ),
        }),
        columnHelper.accessor("buyAmount", {
          header: "Buy",
          cell: ({ row }) => (
            <span className="tabular-nums">
              {row.original.buyAmount
                ? `${row.original.buyAmount} ${row.original.currency}`
                : "—"}
            </span>
          ),
        }),
        columnHelper.accessor("calcMethod", {
          header: "Calc",
        }),
        columnHelper.accessor("transit", {
          header: "Transit",
        }),
        columnHelper.accessor("charges", {
          header: "Charges",
          cell: ({ row }) => (
            <span className="inline-flex items-center gap-1.5 text-muted-foreground">
              <span>{row.original.charges}</span>
              {row.original.chargeExtra > 0 ? (
                <Badge variant="secondary">+{row.original.chargeExtra}</Badge>
              ) : null}
            </span>
          ),
        }),
        columnHelper.display({
          id: "actions",
          enableHiding: false,
          header: "",
          cell: ({ row }) => (
            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <Button
                    type="button"
                    size="icon-sm"
                    variant="ghost"
                    aria-label={`Actions for ${row.original.route}`}
                  />
                }
              >
                <DotsThreeIcon className="size-4" />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem
                  onClick={() =>
                    onSetActive(row.original.rateId, !row.original.isActive)
                  }
                >
                  {row.original.isActive ? "Deactivate" : "Activate"}
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  variant="destructive"
                  onClick={() => onRemove(row.original.rateId)}
                >
                  Remove
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ),
        }),
      ]),
    [
      allSelected,
      currency,
      onRemove,
      onSetActive,
      onToggleAll,
      onToggleRate,
      selectedRateIds,
      someSelected,
    ]
  )

  return (
    <DataTable
      columns={columns}
      data={data}
      emptyMessage="Add a lane to store route, equipment cost, and charges."
      getRowId={(row) => row.id}
      isRowSelected={(row) => row.rateId === selectedRateId}
      isRowMuted={(row) => !contractActive || !row.isActive}
      onRowClick={(row) => onSelect(row.rateId)}
      columnVisibility={columnVisibility}
      onColumnVisibilityChange={onColumnVisibilityChange}
    />
  )
}
