import {
  resolvedNodeStyle,
  snapMm,
  type CanvasNode,
} from "@workspace/documents"
import { CanvasNodeView } from "@workspace/documents/canvas-view"
import type { PackCatalog } from "@workspace/quotes"
import { FitWidth } from "@workspace/ui/components/fit-width"
import { Label } from "@workspace/ui/components/label"
import { useRef, useState } from "react"

import { CanvasTextEditor } from "@/components/editor/canvas-text-editor"
import type { FALLBACK_LETTERHEAD } from "@/lib/quote-record"
import type { sampleFreightRecord } from "@/lib/quote-record"

export function SectionBand({
  title,
  height,
  nodes,
  pack,
  packKind,
  record,
  letterhead,
  row,
  selectedId,
  onSelect,
  onChange,
  onGestureStart,
  onGestureEnd,
}: {
  title: string
  height: number
  nodes: CanvasNode[]
  pack: PackCatalog
  packKind: "quote" | "booking"
  record: ReturnType<typeof sampleFreightRecord>
  letterhead: typeof FALLBACK_LETTERHEAD
  row?: Record<string, unknown>
  selectedId: string | null
  onSelect: (id: string | null) => void
  onChange: (id: string, patch: Partial<CanvasNode>) => void
  onGestureStart: () => void
  onGestureEnd: () => void
}) {
  const [editingId, setEditingId] = useState<string | null>(null)
  const textGesture = useRef(false)

  function endTextGesture() {
    if (!textGesture.current) return
    textGesture.current = false
    onGestureEnd()
  }

  return (
    <FitWidth className="mb-4">
      <div className="mx-auto w-[182mm]">
        <Label className="mb-1 text-muted-foreground">{title}</Label>
        <div
          className="relative bg-white shadow"
          style={{ height: `${height}mm` }}
          onClick={() => {
            setEditingId(null)
            onSelect(null)
          }}
        >
          {nodes.map((node) => (
            <div
              key={node.id}
              className={`absolute border ${
                editingId === node.id ? "cursor-text" : "cursor-move"
              } ${
                selectedId === node.id ? "border-sky-600" : "border-transparent"
              }`}
              style={{
                left: `${node.x}mm`,
                top: `${node.y}mm`,
                width: `${node.w}mm`,
                height: `${node.h}mm`,
              }}
              onClick={(event) => {
                event.stopPropagation()
                onSelect(node.id)
              }}
              onDoubleClick={(event) => {
                if (node.kind !== "text") return
                event.stopPropagation()
                onSelect(node.id)
                setEditingId(node.id)
              }}
              onPointerDown={(event) => {
                if (editingId === node.id) return
                const parent = event.currentTarget.parentElement
                if (!parent) return
                onGestureStart()
                const rect = parent.getBoundingClientRect()
                const startX = ((event.clientX - rect.left) / rect.width) * 182
                const dx = startX - node.x
                const move = (next: PointerEvent) => {
                  const x = snapMm(
                    ((next.clientX - rect.left) / rect.width) * 182 - dx
                  )
                  onChange(node.id, { x: Math.max(0, x) })
                }
                const up = () => {
                  window.removeEventListener("pointermove", move)
                  window.removeEventListener("pointerup", up)
                  onGestureEnd()
                }
                window.addEventListener("pointermove", move)
                window.addEventListener("pointerup", up)
              }}
            >
              {editingId === node.id && node.kind === "text" ? (
                <CanvasTextEditor
                  node={node}
                  onChange={(text) => {
                    if (!textGesture.current) {
                      textGesture.current = true
                      onGestureStart()
                    }
                    onChange(node.id, { text })
                  }}
                  onStyleChange={(patch) =>
                    onChange(node.id, {
                      style: { ...resolvedNodeStyle(node.style), ...patch },
                    })
                  }
                  onDone={() => {
                    endTextGesture()
                    setEditingId(null)
                  }}
                  onGestureStart={onGestureStart}
                  onGestureEnd={onGestureEnd}
                />
              ) : (
                <div className="pointer-events-none relative h-full w-full">
                  <CanvasNodeView
                    node={{ ...node, x: 0, y: 0 }}
                    pack={pack}
                    packKind={packKind}
                    record={record}
                    letterhead={letterhead}
                    row={row}
                  />
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </FitWidth>
  )
}
