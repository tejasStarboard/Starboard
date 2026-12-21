import {
  columnVisibilityFeature,
  flexRender,
  tableFeatures,
  useTable,
  type ColumnDef,
  type ColumnVisibilityState,
  type OnChangeFn,
  type RowData,
} from "@tanstack/react-table"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@workspace/ui/components/table"

export const dataTableFeatures = tableFeatures({
  columnVisibilityFeature,
})

export type DataTableFeatures = typeof dataTableFeatures

interface DataTableProps<TData extends RowData> {
  columns: ColumnDef<DataTableFeatures, TData, unknown>[]
  data: TData[]
  emptyMessage?: string
  getRowId?: (row: TData, index: number) => string
  isRowSelected?: (row: TData) => boolean
  isRowMuted?: (row: TData) => boolean
  onRowClick?: (row: TData) => void
  columnVisibility?: ColumnVisibilityState
  onColumnVisibilityChange?: OnChangeFn<ColumnVisibilityState>
}

function isInteractiveTarget(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return false
  return Boolean(
    target.closest(
      "a, button, input, select, textarea, [role='button'], [role='checkbox'], [role='combobox'], [role='option'], [role='menuitem'], [role='menuitemcheckbox'], [data-slot='checkbox']"
    )
  )
}

export function DataTable<TData extends RowData>({
  columns,
  data,
  emptyMessage = "No results.",
  getRowId,
  isRowSelected,
  isRowMuted,
  onRowClick,
  columnVisibility,
  onColumnVisibilityChange,
}: DataTableProps<TData>) {
  const table = useTable({
    features: dataTableFeatures,
    data,
    columns,
    getRowId,
    state: columnVisibility !== undefined ? { columnVisibility } : {},
    onColumnVisibilityChange,
  })

  return (
    <div className="overflow-hidden border">
      <Table>
        <TableHeader>
          {table.getHeaderGroups().map((headerGroup) => (
            <TableRow key={headerGroup.id} className="hover:bg-transparent">
              {headerGroup.headers.map((header) => (
                <TableHead key={header.id}>
                  {header.isPlaceholder
                    ? null
                    : flexRender(
                        header.column.columnDef.header,
                        header.getContext()
                      )}
                </TableHead>
              ))}
            </TableRow>
          ))}
        </TableHeader>
        <TableBody>
          {table.getRowModel().rows.length ? (
            table.getRowModel().rows.map((row) => (
              <TableRow
                key={row.id}
                data-state={
                  isRowSelected?.(row.original) ? "selected" : undefined
                }
                className={
                  [
                    onRowClick ? "cursor-pointer" : "",
                    isRowSelected?.(row.original) ? "bg-accent" : "",
                    isRowMuted?.(row.original) ? "text-muted-foreground" : "",
                  ]
                    .filter(Boolean)
                    .join(" ") || undefined
                }
                tabIndex={onRowClick ? 0 : undefined}
                onClick={(event) => {
                  if (!onRowClick || isInteractiveTarget(event.target)) return
                  onRowClick(row.original)
                }}
                onKeyDown={(event) => {
                  if (!onRowClick || isInteractiveTarget(event.target)) return
                  if (event.key !== "Enter" && event.key !== " ") return
                  event.preventDefault()
                  onRowClick(row.original)
                }}
              >
                {row.getVisibleCells().map((cell) => (
                  <TableCell key={cell.id}>
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </TableCell>
                ))}
              </TableRow>
            ))
          ) : (
            <TableRow className="hover:bg-transparent">
              <TableCell
                colSpan={Math.max(columns.length, 1)}
                className="h-24 text-center text-muted-foreground"
              >
                {emptyMessage}
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
    </div>
  )
}
