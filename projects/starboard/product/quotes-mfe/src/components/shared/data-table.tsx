import {
  columnVisibilityFeature,
  flexRender,
  rowPaginationFeature,
  tableFeatures,
  useTable,
  type ColumnDef,
  type ColumnVisibilityState,
  type OnChangeFn,
  type PaginationState,
  type RowData,
} from "@tanstack/react-table"
import { FunnelIcon } from "@phosphor-icons/react"
import { Button } from "@workspace/ui/components/button"
import { Label } from "@workspace/ui/components/label"
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@workspace/ui/components/dropdown-menu"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@workspace/ui/components/table"
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationNext,
  PaginationPrevious,
} from "@workspace/ui/components/pagination"

import { FilterCombobox } from "@/components/shared/filter-combobox"

export const dataTableFeatures = tableFeatures({
  columnVisibilityFeature,
  rowPaginationFeature,
})

export type DataTableFeatures = typeof dataTableFeatures

const PAGE_SIZE_OPTIONS = [
  { value: "10", label: "10" },
  { value: "20", label: "20" },
  { value: "50", label: "50" },
]

interface DataTableProps<TData extends RowData> {
  columns: ColumnDef<DataTableFeatures, TData, unknown>[]
  data: TData[]
  emptyMessage?: string
  /** Total rows across all pages (server-side). */
  rowCount: number
  pagination: PaginationState
  onPaginationChange: OnChangeFn<PaginationState>
  columnVisibility?: ColumnVisibilityState
  onColumnVisibilityChange?: OnChangeFn<ColumnVisibilityState>
  loading?: boolean
  onRowClick?: (row: TData) => void
}

function isInteractiveTarget(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return false
  return Boolean(
    target.closest(
      "a, button, input, select, textarea, [role='button'], [role='combobox'], [role='option'], [role='menuitem'], [role='menuitemcheckbox'], [data-slot='select-trigger']"
    )
  )
}

function columnLabel(column: {
  id: string
  columnDef: { header?: unknown }
}): string {
  const header = column.columnDef.header
  if (typeof header === "string") return header
  return column.id
}

export function DataTable<TData extends RowData>({
  columns,
  data,
  emptyMessage = "No results.",
  rowCount,
  pagination,
  onPaginationChange,
  columnVisibility,
  onColumnVisibilityChange,
  loading = false,
  onRowClick,
}: DataTableProps<TData>) {
  const table = useTable({
    features: dataTableFeatures,
    data,
    columns,
    manualPagination: true,
    rowCount,
    state: {
      pagination,
      ...(columnVisibility !== undefined ? { columnVisibility } : {}),
    },
    onPaginationChange,
    onColumnVisibilityChange,
    getRowId: (row, index) => {
      if (
        typeof row === "object" &&
        row !== null &&
        "id" in row &&
        typeof (row as { id: unknown }).id === "string"
      ) {
        return (row as { id: string }).id
      }
      return String(index)
    },
  })

  const pageCount = table.getPageCount()
  const pageIndex = pagination.pageIndex
  const from = rowCount === 0 ? 0 : pageIndex * pagination.pageSize + 1
  const to = Math.min(rowCount, (pageIndex + 1) * pagination.pageSize)
  const canPrev = table.getCanPreviousPage() && !loading
  const canNext = table.getCanNextPage() && !loading
  const hideableColumns = table
    .getAllLeafColumns()
    .filter((column) => column.getCanHide())

  return (
    <div className="flex flex-col gap-3">
      {hideableColumns.length > 0 ? (
        <div className="flex justify-end">
          <DropdownMenu>
            <DropdownMenuTrigger
              render={<Button type="button" variant="outline" size="sm" />}
            >
              <FunnelIcon className="size-4" />
              Columns
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="min-w-64 p-0">
              <DropdownMenuGroup>
                <DropdownMenuLabel className="px-3 py-2.5 text-sm font-medium text-foreground">
                  Choose the columns you want to see
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <div className="grid grid-cols-[1fr_auto] gap-x-6 px-3 pt-1 pb-0.5 text-xs text-muted-foreground">
                  <span>Column</span>
                  <span className="text-right">Visible</span>
                </div>
                <div className="py-1">
                  {hideableColumns.map((column) => (
                    <DropdownMenuCheckboxItem
                      key={column.id}
                      checked={column.getIsVisible()}
                      onCheckedChange={(checked) =>
                        column.toggleVisibility(Boolean(checked))
                      }
                      className="pr-10 pl-3"
                    >
                      {columnLabel(column)}
                    </DropdownMenuCheckboxItem>
                  ))}
                </div>
              </DropdownMenuGroup>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      ) : null}

      <div className="overflow-hidden rounded-lg border">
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
                  className={onRowClick ? "cursor-pointer" : undefined}
                  onClick={(event) => {
                    if (!onRowClick || isInteractiveTarget(event.target)) return
                    onRowClick(row.original)
                  }}
                >
                  {row.getVisibleCells().map((cell) => (
                    <TableCell key={cell.id}>
                      {flexRender(
                        cell.column.columnDef.cell,
                        cell.getContext()
                      )}
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : (
              <TableRow className="hover:bg-transparent">
                <TableCell
                  colSpan={Math.max(table.getVisibleLeafColumns().length, 1)}
                  className="h-24 text-center text-muted-foreground"
                >
                  {loading ? "Loading…" : emptyMessage}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          {rowCount === 0
            ? "0 results"
            : `Showing ${from}–${to} of ${rowCount}`}
        </p>
        <div className="flex flex-wrap items-center gap-3">
          <Label className="flex items-center gap-2 text-sm text-muted-foreground">
            Rows
            <FilterCombobox
              value={String(pagination.pageSize)}
              options={PAGE_SIZE_OPTIONS}
              includeEmpty={false}
              placeholder="Rows"
              aria-label="Rows per page"
              disabled={loading}
              className="w-24"
              onValueChange={(value) => {
                table.setPageSize(Number(value || pagination.pageSize))
              }}
            />
          </Label>
          <Pagination className="mx-0 w-auto justify-end">
            <PaginationContent>
              <PaginationItem>
                <PaginationPrevious
                  href="#"
                  aria-disabled={!canPrev}
                  tabIndex={canPrev ? 0 : -1}
                  className={
                    !canPrev ? "pointer-events-none opacity-50" : undefined
                  }
                  onClick={(event) => {
                    event.preventDefault()
                    if (!canPrev) return
                    table.previousPage()
                  }}
                />
              </PaginationItem>
              <PaginationItem>
                <span className="flex h-8 items-center px-2 text-sm text-muted-foreground">
                  Page {pageCount === 0 ? 0 : pageIndex + 1}
                  {pageCount > 0 ? ` of ${pageCount}` : ""}
                </span>
              </PaginationItem>
              <PaginationItem>
                <PaginationNext
                  href="#"
                  aria-disabled={!canNext}
                  tabIndex={canNext ? 0 : -1}
                  className={
                    !canNext ? "pointer-events-none opacity-50" : undefined
                  }
                  onClick={(event) => {
                    event.preventDefault()
                    if (!canNext) return
                    table.nextPage()
                  }}
                />
              </PaginationItem>
            </PaginationContent>
          </Pagination>
        </div>
      </div>
    </div>
  )
}
