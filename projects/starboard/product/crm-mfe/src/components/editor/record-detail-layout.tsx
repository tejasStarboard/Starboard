import { useMediaQuery } from "@workspace/shell-kit"
import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
} from "@workspace/ui/components/resizable"
import { type ReactNode } from "react"

export function useIsDesktop() {
  return useMediaQuery("(min-width: 1024px)", true)
}

export function RecordDetailLayout({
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
      id="crm-record-detail"
      orientation="horizontal"
      className="min-h-0 flex-1"
    >
      <ResizablePanel
        id="crm-record-main"
        defaultSize="72"
        minSize="40"
        className="min-h-0 min-w-0"
      >
        {main}
      </ResizablePanel>
      <ResizableHandle withHandle />
      <ResizablePanel
        id="crm-record-properties"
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
