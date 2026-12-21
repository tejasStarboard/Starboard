import { Label } from "@workspace/ui/components/label"
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationNext,
  PaginationPrevious,
} from "@workspace/ui/components/pagination"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select"

export const CONTRACT_LANE_PAGE_SIZES = [10, 25, 50] as const

export function ContractLanePagination({
  total,
  pageIndex,
  pageSize,
  disabled = false,
  onPageChange,
  onPageSizeChange,
}: {
  total: number
  pageIndex: number
  pageSize: number
  disabled?: boolean
  onPageChange: (pageIndex: number) => void
  onPageSizeChange: (pageSize: number) => void
}) {
  const pageCount = Math.max(1, Math.ceil(total / pageSize))
  const from = total === 0 ? 0 : pageIndex * pageSize + 1
  const to = Math.min(total, (pageIndex + 1) * pageSize)
  const canPrev = pageIndex > 0
  const canNext = pageIndex < pageCount - 1

  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <p className="text-xs text-muted-foreground">
        {total === 0
          ? "0 lanes"
          : `${from}–${to} of ${total} lane${total === 1 ? "" : "s"}`}
      </p>
      <div className="flex flex-wrap items-center gap-3">
        <Label className="text-muted-foreground">
          Rows
          <Select
            value={String(pageSize)}
            disabled={disabled}
            onValueChange={(value) => {
              const next = Number(value)
              if (
                !CONTRACT_LANE_PAGE_SIZES.includes(
                  next as (typeof CONTRACT_LANE_PAGE_SIZES)[number]
                )
              ) {
                return
              }
              onPageSizeChange(next)
            }}
          >
            <SelectTrigger
              size="sm"
              className="w-16"
              aria-label="Rows per page"
            >
              <SelectValue>{pageSize}</SelectValue>
            </SelectTrigger>
            <SelectContent>
              {CONTRACT_LANE_PAGE_SIZES.map((size) => (
                <SelectItem key={size} value={String(size)}>
                  {size}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Label>
        <Pagination className="mx-0 w-auto justify-end">
          <PaginationContent>
            <PaginationItem>
              <PaginationPrevious
                href="#"
                aria-disabled={!canPrev || disabled}
                className={
                  !canPrev || disabled
                    ? "pointer-events-none opacity-50"
                    : undefined
                }
                onClick={(event) => {
                  event.preventDefault()
                  if (!canPrev || disabled) return
                  onPageChange(pageIndex - 1)
                }}
              />
            </PaginationItem>
            <PaginationItem>
              <PaginationNext
                href="#"
                aria-disabled={!canNext || disabled}
                className={
                  !canNext || disabled
                    ? "pointer-events-none opacity-50"
                    : undefined
                }
                onClick={(event) => {
                  event.preventDefault()
                  if (!canNext || disabled) return
                  onPageChange(pageIndex + 1)
                }}
              />
            </PaginationItem>
          </PaginationContent>
        </Pagination>
      </div>
    </div>
  )
}
