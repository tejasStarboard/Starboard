import { Link } from "@tanstack/react-router"
import { createColumnHelper } from "@tanstack/react-table"
import type { FlattenedRateRow } from "@workspace/contract"
import { useMemo } from "react"

import { DataTable, type DataTableFeatures } from "@/components/data-table"
import { formatValidity, modeLabel } from "@/lib/browse-format"

const columnHelper = createColumnHelper<DataTableFeatures, FlattenedRateRow>()

export function RateSearchTable({
  items,
  selectedId,
  onSelect,
}: {
  items: FlattenedRateRow[]
  selectedId: string | null
  onSelect: (row: FlattenedRateRow) => void
}) {
  const columns = useMemo(
    () =>
      columnHelper.columns([
        columnHelper.accessor("contractName", {
          header: "Contract",
          cell: ({ row }) => (
            <Link
              to="/$contractId"
              params={{ contractId: row.original.contractId }}
              className="font-medium underline underline-offset-4"
            >
              {row.original.contractName}
            </Link>
          ),
        }),
        columnHelper.accessor("carrierName", {
          header: "Carrier",
          cell: ({ row }) => row.original.carrierName ?? "—",
        }),
        columnHelper.display({
          id: "lane",
          header: "Lane",
          cell: ({ row }) =>
            `${row.original.origin || "—"} → ${row.original.destination || "—"}`,
        }),
        columnHelper.accessor("mode", {
          header: "Mode",
          cell: ({ row }) => modeLabel(row.original.mode),
        }),
        columnHelper.accessor("equipmentType", {
          header: "Equipment",
          cell: ({ row }) => (
            <span className="font-mono">{row.original.equipmentType}</span>
          ),
        }),
        columnHelper.accessor("buyAmount", {
          header: "Buy",
          cell: ({ row }) => (
            <span className="tabular-nums">
              {row.original.buyAmount || "—"} {row.original.currency}
            </span>
          ),
        }),
        columnHelper.display({
          id: "validity",
          header: "Validity",
          cell: ({ row }) =>
            formatValidity(row.original.validFrom, row.original.validTo),
        }),
      ]),
    []
  )

  return (
    <DataTable
      columns={columns}
      data={items}
      emptyMessage="Activate a contract with lane rates, or clear the filters."
      getRowId={(row) => row.id}
      isRowSelected={(row) => row.id === selectedId}
      onRowClick={onSelect}
    />
  )
}
