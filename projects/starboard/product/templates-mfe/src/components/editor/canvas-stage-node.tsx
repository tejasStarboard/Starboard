import type { PackCatalog } from "@workspace/quotes"
import {
  collectionRows,
  resolvedNodeStyle,
  sectionHeight,
  snapMm,
  type BindableRecord,
  type CanvasNode,
  type DocumentPackKind,
  type DocumentSection,
  type LetterheadFields,
} from "@workspace/documents"
import {
  CanvasNodeView,
  CanvasSectionView,
} from "@workspace/documents/canvas-view"
import { useRef, useState } from "react"

import { CanvasTextEditor } from "@/components/editor/canvas-text-editor"

export function CanvasStageNode({
  node,
  pack,
  packKind,
  record,
  letterhead,
  section,
  selected,
  entered,
  drillGroupId,
  onSelect,
  onEnterGroup,
  onChangeNode,
  onNudgeSelection,
  onGestureStart,
  onGestureEnd,
  pointToMm,
  onDragChange,
}: {
  node: CanvasNode
  pack: PackCatalog
  packKind: DocumentPackKind
  record: BindableRecord
  letterhead: LetterheadFields
  section?: DocumentSection
  selected: boolean
  entered: boolean
  drillGroupId: string | null
  onSelect: (id: string | null, shift?: boolean) => void
  onEnterGroup: (groupId: string, childId?: string) => void
  onChangeNode: (id: string, patch: Partial<CanvasNode>) => void
  onNudgeSelection: (dx: number, dy: number) => void
  onGestureStart: () => void
  onGestureEnd: () => void
  pointToMm: (event: { clientX: number; clientY: number }) => {
    x: number
    y: number
  }
  onDragChange?: (active: boolean) => void
}) {
  const drag = useRef<{ x: number; y: number } | null>(null)
  const textGesture = useRef(false)
  const [editing, setEditing] = useState(false)

  function endTextGesture() {
    if (!textGesture.current) return
    textGesture.current = false
    onGestureEnd()
  }
  if (!selected && editing) setEditing(false)
  const sectionRows = section
    ? collectionRows(record, section.document.collectionKey)
    : []
  const height =
    node.kind === "section" && section
      ? Math.max(node.h, sectionHeight(section.document, sectionRows.length))
      : node.h
  const isGroup = node.kind === "group"

  return (
    <div
      className={`absolute border select-none ${
        selected || entered
          ? "border-sky-600"
          : isGroup
            ? "border-transparent"
            : "border-transparent hover:border-sky-300"
      } ${editing ? "cursor-text select-text" : "cursor-move"}`}
      style={{
        left: `${node.x}mm`,
        top: `${node.y}mm`,
        width: `${node.w}mm`,
        height: `${height}mm`,
        overflow: node.kind === "shape" || isGroup ? "visible" : undefined,
        zIndex: isGroup ? 0 : selected ? 20 : 1,
        background: isGroup ? "transparent" : undefined,
        pointerEvents: isGroup && !selected && !entered ? "none" : undefined,
        transform:
          [
            node.rotation ? `rotate(${node.rotation}deg)` : "",
            node.flipX ? "scaleX(-1)" : "",
            node.flipY ? "scaleY(-1)" : "",
          ]
            .filter(Boolean)
            .join(" ") || undefined,
        transformOrigin: "center center",
      }}
      onClick={(event) => {
        event.stopPropagation()
      }}
      onDoubleClick={(event) => {
        event.stopPropagation()
        if (drillGroupId) {
          onEnterGroup(drillGroupId, isGroup ? undefined : node.id)
          return
        }
        if (node.kind !== "text") return
        onSelect(node.id)
        setEditing(true)
      }}
      onPointerDown={(event) => {
        event.stopPropagation()
        if (event.shiftKey) {
          onSelect(node.id, true)
          return
        }
        if (!selected) onSelect(node.id)
        if (editing) return
        const point = pointToMm(event)
        drag.current = { x: point.x, y: point.y }
        onGestureStart()
        onDragChange?.(true)
        event.currentTarget.setPointerCapture(event.pointerId)
      }}
      onPointerMove={(event) => {
        if (!drag.current) return
        const point = pointToMm(event)
        const dx = snapMm(point.x - drag.current.x)
        const dy = snapMm(point.y - drag.current.y)
        if (dx === 0 && dy === 0) return
        drag.current = { x: point.x, y: point.y }
        onNudgeSelection(dx, dy)
      }}
      onPointerUp={() => {
        if (drag.current) onGestureEnd()
        drag.current = null
        onDragChange?.(false)
      }}
      onPointerCancel={() => {
        if (drag.current) onGestureEnd()
        drag.current = null
        onDragChange?.(false)
      }}
    >
      {isGroup ? (
        <div className="pointer-events-none h-full w-full" />
      ) : node.kind === "section" ? (
        section ? (
          <div className="pointer-events-none relative h-full w-full overflow-hidden">
            <CanvasSectionView
              node={{
                ...node,
                x: 0,
                y: 0,
                h: height,
                rotation: 0,
                flipX: false,
                flipY: false,
                renderPage: node.page,
                sectionRows,
              }}
              section={section.document}
              pack={pack}
              packKind={packKind}
              record={record}
              letterhead={letterhead}
            />
          </div>
        ) : (
          <div className="flex h-full items-center justify-center border border-dashed border-neutral-400 bg-neutral-50 text-[10px] text-neutral-600">
            Section
          </div>
        )
      ) : editing && node.kind === "text" ? (
        <CanvasTextEditor
          node={node}
          onChange={(text) => {
            if (!textGesture.current) {
              textGesture.current = true
              onGestureStart()
            }
            onChangeNode(node.id, { text })
          }}
          onStyleChange={(patch) =>
            onChangeNode(node.id, {
              style: { ...resolvedNodeStyle(node.style), ...patch },
            })
          }
          onDone={() => {
            endTextGesture()
            setEditing(false)
          }}
          onGestureStart={onGestureStart}
          onGestureEnd={onGestureEnd}
        />
      ) : (
        <div
          className="pointer-events-none relative h-full w-full"
          style={{ overflow: node.kind === "shape" ? "visible" : undefined }}
        >
          <CanvasNodeView
            node={{
              ...node,
              x: 0,
              y: 0,
              rotation: 0,
              flipX: false,
              flipY: false,
            }}
            pack={pack}
            packKind={packKind}
            record={record}
            letterhead={letterhead}
          />
        </div>
      )}
      {selected && !isGroup ? (
        <button
          type="button"
          aria-label="Resize"
          className="absolute right-0 bottom-0 size-2.5 cursor-se-resize bg-sky-600"
          onPointerDown={(event) => {
            event.stopPropagation()
            onGestureStart()
            const start = pointToMm(event)
            const origin = { w: node.w, h: node.h, x: start.x, y: start.y }
            const move = (next: PointerEvent) => {
              const point = pointToMm(next)
              onChangeNode(node.id, {
                w: snapMm(Math.max(8, origin.w + (point.x - origin.x))),
                h: snapMm(Math.max(4, origin.h + (point.y - origin.y))),
              })
            }
            const up = () => {
              window.removeEventListener("pointermove", move)
              window.removeEventListener("pointerup", up)
              onGestureEnd()
            }
            window.addEventListener("pointermove", move)
            window.addEventListener("pointerup", up)
          }}
        />
      ) : null}
    </div>
  )
}
