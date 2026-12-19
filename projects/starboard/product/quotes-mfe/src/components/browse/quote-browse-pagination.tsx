import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationNext,
  PaginationPrevious,
} from "@workspace/ui/components/pagination"
import type { PaginationState } from "@tanstack/react-table"

type QuoteBrowsePaginationProps = {
  total: number
  pagination: PaginationState
  onPaginationChange: (next: PaginationState) => void
  disabled?: boolean
}

export function QuoteBrowsePagination({
  total,
  pagination,
  onPaginationChange,
  disabled = false,
}: QuoteBrowsePaginationProps) {
  const pageCount = Math.max(1, Math.ceil(total / pagination.pageSize))
  const page = pagination.pageIndex
  const canPrev = page > 0
  const canNext = page < pageCount - 1

  if (total <= pagination.pageSize) return null

  return (
    <div className="flex items-center justify-between gap-3">
      <p className="text-xs text-muted-foreground">
        Page {page + 1} of {pageCount} · {total} quotes
      </p>
      <Pagination>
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
                onPaginationChange({
                  ...pagination,
                  pageIndex: page - 1,
                })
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
                onPaginationChange({
                  ...pagination,
                  pageIndex: page + 1,
                })
              }}
            />
          </PaginationItem>
        </PaginationContent>
      </Pagination>
    </div>
  )
}
