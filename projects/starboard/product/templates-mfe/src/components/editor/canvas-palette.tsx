import {
  connectorCatalog,
  type CanvasNodeKind,
  type CanvasShape,
  type DataConnector,
  type DocumentPackKind,
  type DocumentSection,
} from "@workspace/documents"
import type { PackCatalog } from "@workspace/quotes"
import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"
import { Label } from "@workspace/ui/components/label"
import { ScrollArea } from "@workspace/ui/components/scroll-area"
import { useMemo, useState } from "react"

export type PalettePayload =
  | { type: "kind"; kind: CanvasNodeKind; shape?: CanvasShape }
  | { type: "connector"; connector: DataConnector }
  | { type: "section"; section: DocumentSection }

export function encodePalettePayload(payload: PalettePayload): string {
  return JSON.stringify(payload)
}

export function decodePalettePayload(raw: string): PalettePayload | null {
  try {
    return JSON.parse(raw) as PalettePayload
  } catch {
    return null
  }
}

export function CanvasPalette({
  pack,
  packKind,
  sections,
  onAdd,
}: {
  pack: PackCatalog
  packKind: DocumentPackKind
  sections: DocumentSection[]
  onAdd: (payload: PalettePayload) => void
}) {
  const [query, setQuery] = useState("")
  const connectors = useMemo(
    () => connectorCatalog(packKind, pack),
    [pack, packKind]
  )
  const filtered = connectors.filter((item) =>
    item.label.toLowerCase().includes(query.trim().toLowerCase())
  )

  function dragProps(payload: PalettePayload) {
    return {
      draggable: true,
      onDragStart: (event: React.DragEvent) => {
        event.dataTransfer.setData("text/plain", encodePalettePayload(payload))
      },
      onClick: () => onAdd(payload),
    }
  }

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="border-b p-3">
        <Label className="mb-2">Objects</Label>
        <div className="grid grid-cols-2 gap-1.5">
          <Button
            size="sm"
            variant="outline"
            {...dragProps({ type: "kind", kind: "text" })}
          >
            Text
          </Button>
          <Button
            size="sm"
            variant="outline"
            {...dragProps({ type: "kind", kind: "image" })}
          >
            Image
          </Button>
          <Button
            size="sm"
            variant="outline"
            {...dragProps({ type: "kind", kind: "shape", shape: "rect" })}
          >
            Rectangle
          </Button>
          <Button
            size="sm"
            variant="outline"
            {...dragProps({ type: "kind", kind: "shape", shape: "ellipse" })}
          >
            Ellipse
          </Button>
          <Button
            size="sm"
            variant="outline"
            {...dragProps({ type: "kind", kind: "shape", shape: "line" })}
          >
            Line
          </Button>
          <Button
            size="sm"
            variant="outline"
            {...dragProps({ type: "kind", kind: "variable" })}
          >
            Variable
          </Button>
        </div>
      </div>
      <div className="border-b p-3">
        <Label className="mb-2">Sections</Label>
        <div className="flex flex-col gap-1">
          {sections.map((section) => (
            <Button
              key={section.id}
              size="sm"
              variant="ghost"
              className="justify-start"
              {...dragProps({ type: "section", section })}
            >
              {section.name}
            </Button>
          ))}
        </div>
      </div>
      <div className="flex min-h-0 flex-1 flex-col p-3">
        <Label className="mb-2" htmlFor="connector-search">
          Data connectors
        </Label>
        <Input
          id="connector-search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search fields"
          className="mb-2 h-8"
        />
        <ScrollArea className="min-h-0 flex-1">
          <div className="flex flex-col gap-1 pr-2">
            {filtered.map((connector) => (
              <Button
                key={connector.id}
                size="sm"
                variant="ghost"
                className="h-auto justify-start py-1.5 text-left"
                {...dragProps({ type: "connector", connector })}
              >
                <span className="truncate">{connector.label}</span>
              </Button>
            ))}
          </div>
        </ScrollArea>
      </div>
    </div>
  )
}
