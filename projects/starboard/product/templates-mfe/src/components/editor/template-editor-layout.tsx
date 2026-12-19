import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
} from "@workspace/ui/components/resizable"
import { ScrollArea } from "@workspace/ui/components/scroll-area"
import type { ReactNode } from "react"

export function TemplateEditorLayout({
  left,
  center,
  right,
}: {
  left: ReactNode
  center: ReactNode
  right: ReactNode
}) {
  return (
    <ResizablePanelGroup
      id="template-editor"
      orientation="horizontal"
      className="min-h-0 flex-1"
    >
      <ResizablePanel
        id="template-blocks"
        defaultSize={240}
        minSize={180}
        maxSize={420}
        className="min-h-0 min-w-0"
      >
        <aside className="flex h-full min-h-0 flex-col">{left}</aside>
      </ResizablePanel>
      <ResizableHandle withHandle className="w-1.5" />
      <ResizablePanel
        id="template-canvas"
        minSize={280}
        className="min-h-0 min-w-0"
      >
        {center}
      </ResizablePanel>
      <ResizableHandle withHandle className="w-1.5" />
      <ResizablePanel
        id="template-inspector"
        defaultSize={280}
        minSize={220}
        maxSize={480}
        className="min-h-0 min-w-0"
      >
        <ScrollArea className="h-full">
          <aside className="min-h-full">{right}</aside>
        </ScrollArea>
      </ResizablePanel>
    </ResizablePanelGroup>
  )
}
