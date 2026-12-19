import type { PackCatalog } from "@workspace/quotes"
import {
  snapMm,
  type BindableRecord,
  type DocumentBlock,
  type LetterheadFields,
  type TemplateDocument,
} from "@workspace/documents"
import { useRef } from "react"

import { BlockView } from "@/components/editor/block-view"

const PAGE_W = 210
const PAGE_H = 297

export function TemplateCanvas({
  document,
  pack,
  record,
  letterhead,
  selectedId,
  editable,
  onSelect,
  onChangeBlock,
  onDropItem,
}: {
  document: TemplateDocument
  pack: PackCatalog
  record: BindableRecord
  letterhead: LetterheadFields
  selectedId: string | null
  editable: boolean
  onSelect: (id: string | null) => void
  onChangeBlock: (id: string, patch: Partial<DocumentBlock>) => void
  onDropItem: (payload: string, x: number, y: number) => void
}) {
  const pageRef = useRef<HTMLDivElement>(null)

  function pointToMm(event: { clientX: number; clientY: number }) {
    const page = pageRef.current
    if (!page) return { x: 12, y: 36 }
    const rect = page.getBoundingClientRect()
    const x = ((event.clientX - rect.left) / rect.width) * PAGE_W
    const y = ((event.clientY - rect.top) / rect.height) * PAGE_H
    return { x: snapMm(x), y: snapMm(y) }
  }

  return (
    <div
      ref={pageRef}
      className="relative mx-auto h-[297mm] w-[210mm] bg-white text-black shadow-lg"
      onClick={() => onSelect(null)}
      onDragOver={(event) => {
        if (!editable) return
        event.preventDefault()
      }}
      onDrop={(event) => {
        if (!editable) return
        event.preventDefault()
        const payload = event.dataTransfer.getData("text/plain")
        if (!payload) return
        const point = pointToMm(event)
        onDropItem(payload, point.x, point.y)
      }}
    >
      {document.blocks.map((block) => (
        <CanvasBlock
          key={block.id}
          block={block}
          pack={pack}
          record={record}
          letterhead={letterhead}
          selected={selectedId === block.id}
          editable={editable}
          onSelect={onSelect}
          onChangeBlock={onChangeBlock}
          pointToMm={pointToMm}
        />
      ))}
    </div>
  )
}

function CanvasBlock({
  block,
  pack,
  record,
  letterhead,
  selected,
  editable,
  onSelect,
  onChangeBlock,
  pointToMm,
}: {
  block: DocumentBlock
  pack: PackCatalog
  record: BindableRecord
  letterhead: LetterheadFields
  selected: boolean
  editable: boolean
  onSelect: (id: string | null) => void
  onChangeBlock: (id: string, patch: Partial<DocumentBlock>) => void
  pointToMm: (event: { clientX: number; clientY: number }) => {
    x: number
    y: number
  }
}) {
  const drag = useRef<{ dx: number; dy: number } | null>(null)

  return (
    <div
      className={`absolute overflow-hidden border ${
        selected ? "border-sky-600" : "border-transparent"
      } ${editable ? "cursor-move" : ""}`}
      style={{
        left: `${block.x}mm`,
        top: `${block.y}mm`,
        width: `${block.w}mm`,
        height: `${block.h}mm`,
      }}
      onClick={(event) => {
        event.stopPropagation()
        onSelect(block.id)
      }}
      onPointerDown={(event) => {
        if (!editable) return
        event.stopPropagation()
        onSelect(block.id)
        const point = pointToMm(event)
        drag.current = { dx: point.x - block.x, dy: point.y - block.y }
        event.currentTarget.setPointerCapture(event.pointerId)
      }}
      onPointerMove={(event) => {
        if (!editable || !drag.current) return
        const point = pointToMm(event)
        onChangeBlock(block.id, {
          x: snapMm(Math.max(0, point.x - drag.current.dx)),
          y: snapMm(Math.max(0, point.y - drag.current.dy)),
        })
      }}
      onPointerUp={() => {
        drag.current = null
      }}
    >
      <BlockView
        block={block}
        pack={pack}
        record={record}
        letterhead={letterhead}
      />
      {selected && editable ? (
        <button
          type="button"
          aria-label="Resize block"
          className="absolute right-0 bottom-0 size-2.5 cursor-se-resize bg-sky-600"
          onPointerDown={(event) => {
            event.stopPropagation()
            const start = pointToMm(event)
            const origin = { w: block.w, h: block.h, x: start.x, y: start.y }
            const target = event.currentTarget
            target.setPointerCapture(event.pointerId)
            const move = (next: PointerEvent) => {
              const point = pointToMm(next)
              onChangeBlock(block.id, {
                w: snapMm(Math.max(16, origin.w + (point.x - origin.x))),
                h: snapMm(Math.max(10, origin.h + (point.y - origin.y))),
              })
            }
            const up = () => {
              window.removeEventListener("pointermove", move)
              window.removeEventListener("pointerup", up)
            }
            window.addEventListener("pointermove", move)
            window.addEventListener("pointerup", up)
          }}
        />
      ) : null}
    </div>
  )
}
