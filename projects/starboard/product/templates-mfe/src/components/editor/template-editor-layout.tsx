import { useMediaQuery } from "@workspace/shell-kit"
import { Button } from "@workspace/ui/components/button"
import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
} from "@workspace/ui/components/resizable"
import { ScrollArea } from "@workspace/ui/components/scroll-area"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@workspace/ui/components/sheet"
import { useState, type ReactNode } from "react"

export function TemplateEditorLayout({
  left,
  center,
  right,
}: {
  left: ReactNode
  center: ReactNode
  right: ReactNode
}) {
  const isDesktop = useMediaQuery("(min-width: 768px)", true)
  const [panel, setPanel] = useState<"blocks" | "inspect" | null>(null)

  if (!isDesktop) {
    return (
      <div className="flex min-h-0 flex-1 flex-col">
        <div className="min-h-0 flex-1 overflow-hidden">{center}</div>
        <div className="flex shrink-0 gap-2 border-t bg-background p-2">
          <Button
            type="button"
            variant="outline"
            className="h-11 flex-1"
            onClick={() => setPanel("blocks")}
          >
            Blocks
          </Button>
          <Button
            type="button"
            variant="outline"
            className="h-11 flex-1"
            onClick={() => setPanel("inspect")}
          >
            Inspect
          </Button>
        </div>
        <Sheet
          open={panel === "blocks"}
          onOpenChange={(open) => setPanel(open ? "blocks" : null)}
        >
          <SheetContent
            side="bottom"
            className="flex h-[75vh] max-h-[75vh] flex-col gap-0 p-0"
          >
            <SheetHeader className="border-b pr-12">
              <SheetTitle>Blocks</SheetTitle>
              <SheetDescription>
                Add objects, fields, and sections to the page.
              </SheetDescription>
            </SheetHeader>
            <div className="min-h-0 flex-1 overflow-auto">{left}</div>
          </SheetContent>
        </Sheet>
        <Sheet
          open={panel === "inspect"}
          onOpenChange={(open) => setPanel(open ? "inspect" : null)}
        >
          <SheetContent
            side="bottom"
            className="flex h-[75vh] max-h-[75vh] flex-col gap-0 p-0"
          >
            <SheetHeader className="border-b pr-12">
              <SheetTitle>Inspect</SheetTitle>
              <SheetDescription>
                Edit the selected object on the page.
              </SheetDescription>
            </SheetHeader>
            <div className="min-h-0 flex-1 overflow-auto">{right}</div>
          </SheetContent>
        </Sheet>
      </div>
    )
  }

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
