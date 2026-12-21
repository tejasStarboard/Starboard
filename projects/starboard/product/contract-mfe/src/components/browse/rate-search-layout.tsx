import { useMediaQuery } from "@workspace/shell-kit"
import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
} from "@workspace/ui/components/resizable"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@workspace/ui/components/sheet"
import type { FlattenedRateRow } from "@workspace/contract"
import type { ReactNode } from "react"

import { RateSearchDetail } from "@/components/browse/rate-search-detail"

export function RateSearchLayout({
  table,
  selected,
  onClose,
}: {
  table: ReactNode
  selected: FlattenedRateRow | null
  onClose: () => void
}) {
  const isDesktop = useMediaQuery("(min-width: 1024px)", true)

  if (!selected) {
    return <div className="min-h-0 flex-1 overflow-auto">{table}</div>
  }

  if (!isDesktop) {
    return (
      <>
        <div className="min-h-0 flex-1 overflow-auto">{table}</div>
        <Sheet open onOpenChange={(open) => !open && onClose()}>
          <SheetContent
            side="bottom"
            className="h-[70vh] p-0"
            showCloseButton={false}
          >
            <SheetHeader className="sr-only">
              <SheetTitle>Rate details</SheetTitle>
              <SheetDescription>
                Lane, equipment, buy amount, and charges for the selected rate.
              </SheetDescription>
            </SheetHeader>
            <RateSearchDetail row={selected} onClose={onClose} />
          </SheetContent>
        </Sheet>
      </>
    )
  }

  return (
    <ResizablePanelGroup
      id="catalog-rate-search"
      orientation="vertical"
      className="min-h-0 flex-1"
    >
      <ResizablePanel
        id="catalog-rate-table"
        defaultSize="50"
        minSize="28"
        className="min-h-0 min-w-0"
      >
        <div className="h-full min-h-0 overflow-auto">{table}</div>
      </ResizablePanel>
      <ResizableHandle withHandle />
      <ResizablePanel
        id="catalog-rate-detail"
        defaultSize="50"
        minSize="32"
        className="min-h-0 min-w-0"
      >
        <RateSearchDetail row={selected} onClose={onClose} />
      </ResizablePanel>
    </ResizablePanelGroup>
  )
}
