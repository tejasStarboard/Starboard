import type { ReactNode } from "react"

import { cn } from "@workspace/ui/lib/utils"

export function A4Page({
  children,
  pageNumber,
  pageCount,
  last = false,
}: {
  children: ReactNode
  pageNumber: number
  pageCount: number
  last?: boolean
}) {
  return (
    <div
      className={cn(
        "relative mx-auto box-border h-[297mm] w-[210mm] overflow-hidden bg-white p-[20mm] text-black shadow-lg",
        "print:m-0 print:h-[297mm] print:shadow-none",
        last ? "print:break-after-auto" : "print:break-after-page"
      )}
    >
      <div className="flex h-full min-h-0 flex-col">
        <div className="min-h-0 flex-1 overflow-hidden">{children}</div>
        <p className="mt-3 shrink-0 text-right text-[10px] text-neutral-500 tabular-nums">
          {pageNumber} / {pageCount}
        </p>
      </div>
    </div>
  )
}
