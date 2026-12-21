import { BoatIcon } from "@phosphor-icons/react"
import { Link } from "@tanstack/react-router"
import { useMediaQuery } from "@workspace/shell-kit"
import { RemoteTopBar } from "@workspace/ui/components/remote-top-bar"
import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
} from "@workspace/ui/components/resizable"
import { Skeleton } from "@workspace/ui/components/skeleton"
import { type ReactNode } from "react"

export function useIsDesktop() {
  return useMediaQuery("(min-width: 1024px)", true)
}

export function BookingDetailLayout({
  main,
  side,
}: {
  main: ReactNode
  side?: ReactNode
}) {
  const isDesktop = useIsDesktop()

  if (!isDesktop) {
    return (
      <div className="flex min-h-0 flex-1 flex-col overflow-hidden">{main}</div>
    )
  }

  return (
    <ResizablePanelGroup
      id="booking-detail"
      orientation="horizontal"
      className="min-h-0 flex-1"
    >
      <ResizablePanel
        id="booking-main"
        defaultSize="72"
        minSize="40"
        className="min-h-0 min-w-0"
      >
        {main}
      </ResizablePanel>
      <ResizableHandle withHandle />
      <ResizablePanel
        id="booking-properties"
        defaultSize="28"
        minSize={260}
        maxSize="48"
        className="min-h-0 min-w-0"
      >
        {side}
      </ResizablePanel>
    </ResizablePanelGroup>
  )
}

export function BookingDetailLoading() {
  const isDesktop = useIsDesktop()
  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
      <RemoteTopBar
        icon={<BoatIcon />}
        rootLabel="Bookings"
        rootLink={<Link to="/" />}
        current={{ label: "Loading…", className: "font-mono" }}
      />
      <BookingDetailLayout
        main={
          <div className="flex h-full min-h-0 flex-col gap-4 overflow-y-auto p-4 md:p-6">
            <Skeleton className="h-4 w-32" />
            <Skeleton className="h-8 w-2/3" />
            <Skeleton className="h-40 w-full" />
          </div>
        }
        side={
          isDesktop ? (
            <div className="flex h-full min-h-0 flex-col gap-3 overflow-y-auto border-t p-4 lg:border-t-0 lg:border-l">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-8 w-full" />
              <Skeleton className="h-8 w-full" />
              <Skeleton className="h-8 w-full" />
            </div>
          ) : undefined
        }
      />
    </div>
  )
}
