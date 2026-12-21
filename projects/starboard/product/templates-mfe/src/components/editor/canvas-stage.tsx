import type { PackCatalog } from "@workspace/quotes"
import {
  PAGE_HEIGHT_MM,
  PAGE_WIDTH_MM,
  ancestorChain,
  canvasPageCount,
  localPageY,
  selectableTarget,
  snapMm,
  type BindableRecord,
  type CanvasDocument,
  type CanvasNode,
  type DocumentPackKind,
  type DocumentSection,
  type LetterheadFields,
} from "@workspace/documents"
import { FitWidth } from "@workspace/ui/components/fit-width"
import { useRef, useState } from "react"

import { CanvasPageGuides } from "@/components/editor/canvas-page-guides"
import { CanvasStageNode } from "@/components/editor/canvas-stage-node"

export type CanvasViewMode = "unpaged" | "paged"

export function CanvasStage({
  document,
  pack,
  packKind,
  record,
  letterhead,
  sections,
  selectedIds,
  enteredGroupId,
  view,
  onSelect,
  onSelectIds,
  onEnterGroup,
  onChangeNode,
  onNudgeSelection,
  onGestureStart,
  onGestureEnd,
  onDropPayload,
}: {
  document: CanvasDocument
  pack: PackCatalog
  packKind: DocumentPackKind
  record: BindableRecord
  letterhead: LetterheadFields
  sections: DocumentSection[]
  selectedIds: string[]
  enteredGroupId: string | null
  view: CanvasViewMode
  onSelect: (id: string | null, shift?: boolean) => void
  onSelectIds: (ids: string[], additive?: boolean) => void
  onEnterGroup: (groupId: string, childId?: string) => void
  onChangeNode: (id: string, patch: Partial<CanvasNode>) => void
  onNudgeSelection: (dx: number, dy: number) => void
  onGestureStart: () => void
  onGestureEnd: () => void
  onDropPayload: (payload: string, x: number, y: number) => void
}) {
  const pages = Math.max(1, canvasPageCount(document.nodes))
  const sheetProps = {
    document,
    pack,
    packKind,
    record,
    letterhead,
    sections,
    selectedIds,
    enteredGroupId,
    onSelect,
    onSelectIds,
    onEnterGroup,
    onChangeNode,
    onNudgeSelection,
    onGestureStart,
    onGestureEnd,
    onDropPayload,
  }

  if (view === "unpaged") {
    return (
      <div className="px-3 py-4 md:px-0 md:py-6">
        <FitWidth>
          <CanvasSheet
            pages={pages + 1}
            originY={0}
            showBreaks
            {...sheetProps}
          />
        </FitWidth>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-6 px-3 py-4 md:px-0 md:py-6">
      {Array.from({ length: pages }, (_, index) => (
        <FitWidth key={index}>
          <CanvasSheet
            pages={1}
            originY={index * PAGE_HEIGHT_MM}
            showBreaks={false}
            pageLabel={index + 1}
            {...sheetProps}
          />
        </FitWidth>
      ))}
    </div>
  )
}

function drillGroupId(
  nodes: CanvasNode[],
  clickedId: string,
  enteredGroupId: string | null
): string | null {
  const targetId = selectableTarget(nodes, clickedId, enteredGroupId)
  const target = nodes.find((node) => node.id === targetId)
  return target?.kind === "group" ? target.id : null
}

function CanvasSheet({
  pages,
  originY,
  showBreaks,
  pageLabel,
  document,
  pack,
  packKind,
  record,
  letterhead,
  sections,
  selectedIds,
  enteredGroupId,
  onSelect,
  onSelectIds,
  onEnterGroup,
  onChangeNode,
  onNudgeSelection,
  onGestureStart,
  onGestureEnd,
  onDropPayload,
}: {
  pages: number
  originY: number
  showBreaks: boolean
  pageLabel?: number
  document: CanvasDocument
  pack: PackCatalog
  packKind: DocumentPackKind
  record: BindableRecord
  letterhead: LetterheadFields
  sections: DocumentSection[]
  selectedIds: string[]
  enteredGroupId: string | null
  onSelect: (id: string | null, shift?: boolean) => void
  onSelectIds: (ids: string[], additive?: boolean) => void
  onEnterGroup: (groupId: string, childId?: string) => void
  onChangeNode: (id: string, patch: Partial<CanvasNode>) => void
  onNudgeSelection: (dx: number, dy: number) => void
  onGestureStart: () => void
  onGestureEnd: () => void
  onDropPayload: (payload: string, x: number, y: number) => void
}) {
  const sheetRef = useRef<HTMLDivElement>(null)
  const [draggingId, setDraggingId] = useState<string | null>(null)
  const marqueeStart = useRef<{ x: number; y: number; shift: boolean } | null>(
    null
  )
  const [marquee, setMarquee] = useState<{
    x: number
    y: number
    w: number
    h: number
  } | null>(null)
  const sheetBottom = originY + pages * PAGE_HEIGHT_MM
  const nodes = document.nodes
    .flatMap((node) => {
      if (node.repeat === "every-page") {
        if (showBreaks) {
          return Array.from({ length: pages }, (_, index) => ({
            key: `${index}-${node.id}`,
            display: { ...node, y: index * PAGE_HEIGHT_MM + node.y },
            repeat: true,
          }))
        }
        return [{ key: node.id, display: { ...node }, repeat: true }]
      }
      const onSheet = node.y + node.h > originY && node.y < sheetBottom
      if (!onSheet && draggingId !== node.id) return []
      return [
        {
          key: node.id,
          display: { ...node, y: node.y - originY },
          repeat: false,
        },
      ]
    })
    .sort(
      (a, b) =>
        Number(b.display.kind === "group") - Number(a.display.kind === "group")
    )

  function sheetPoint(
    event: { clientX: number; clientY: number },
    snap = true
  ) {
    const el = sheetRef.current
    if (!el) return { x: 14, y: 20 }
    const rect = el.getBoundingClientRect()
    const x = ((event.clientX - rect.left) / rect.width) * PAGE_WIDTH_MM
    const y =
      ((event.clientY - rect.top) / rect.height) * pages * PAGE_HEIGHT_MM
    return snap ? { x: snapMm(x), y: snapMm(y) } : { x, y }
  }

  function marqueeBox(
    start: { x: number; y: number },
    point: { x: number; y: number }
  ) {
    return {
      x: Math.min(start.x, point.x),
      y: Math.min(start.y, point.y),
      w: Math.abs(point.x - start.x),
      h: Math.abs(point.y - start.y),
    }
  }

  function finishMarquee(box: { x: number; y: number; w: number; h: number }) {
    const start = marqueeStart.current
    marqueeStart.current = null
    setMarquee(null)
    if (!start) return
    if (box.w < 1 && box.h < 1) {
      if (!start.shift) onSelect(null)
      return
    }
    const ids = nodes
      .filter((item) => (item.display.parentId ?? null) === enteredGroupId)
      .filter((item) => {
        const node = item.display
        return (
          node.x < box.x + box.w &&
          node.x + node.w > box.x &&
          node.y < box.y + box.h &&
          node.y + node.h > box.y
        )
      })
      .map((item) => item.display.id)
    onSelectIds([...new Set(ids)], start.shift)
  }

  function changeDisplayedNode(
    id: string,
    patch: Partial<CanvasNode>,
    repeat: boolean
  ) {
    if (repeat) {
      onChangeNode(
        id,
        patch.y == null ? patch : { ...patch, y: localPageY(patch.y) }
      )
      return
    }
    onChangeNode(
      id,
      patch.y == null ? patch : { ...patch, y: originY + patch.y }
    )
  }

  return (
    <div
      ref={sheetRef}
      className="relative mx-auto overflow-visible bg-white text-black shadow-lg select-none"
      style={{
        width: `${PAGE_WIDTH_MM}mm`,
        height: `${pages * PAGE_HEIGHT_MM}mm`,
      }}
      onPointerDown={(event) => {
        if (event.button !== 0) return
        event.preventDefault()
        const point = sheetPoint(event, false)
        marqueeStart.current = { x: point.x, y: point.y, shift: event.shiftKey }
        setMarquee({ x: point.x, y: point.y, w: 0, h: 0 })
        event.currentTarget.setPointerCapture(event.pointerId)
      }}
      onPointerMove={(event) => {
        if (!marqueeStart.current) return
        setMarquee(marqueeBox(marqueeStart.current, sheetPoint(event, false)))
      }}
      onPointerUp={(event) => {
        if (!marqueeStart.current) return
        finishMarquee(
          marqueeBox(marqueeStart.current, sheetPoint(event, false))
        )
      }}
      onPointerCancel={() => {
        marqueeStart.current = null
        setMarquee(null)
      }}
      onDragOver={(event) => event.preventDefault()}
      onDrop={(event) => {
        event.preventDefault()
        const payload = event.dataTransfer.getData("text/plain")
        if (!payload) return
        const point = sheetPoint(event)
        onDropPayload(payload, point.x, originY + point.y)
      }}
    >
      <CanvasPageGuides pages={pages} showBreaks={showBreaks} />
      {pageLabel ? (
        <span className="pointer-events-none absolute top-1.5 right-2 text-[10px] text-neutral-500">
          Page {pageLabel}
        </span>
      ) : null}
      {marquee ? (
        <div
          className="pointer-events-none absolute border border-sky-600 bg-sky-500/10"
          style={{
            left: `${marquee.x}mm`,
            top: `${marquee.y}mm`,
            width: `${marquee.w}mm`,
            height: `${marquee.h}mm`,
          }}
        />
      ) : null}
      {nodes.map((item) => {
        const targetId = selectableTarget(
          document.nodes,
          item.display.id,
          enteredGroupId
        )
        const entered =
          enteredGroupId != null &&
          ancestorChain(document.nodes, item.display.id).some(
            (node) => node.id === enteredGroupId
          )
        return (
          <CanvasStageNode
            key={item.key}
            node={item.display}
            pack={pack}
            packKind={packKind}
            record={record}
            letterhead={letterhead}
            section={sections.find(
              (section) => section.id === item.display.sectionId
            )}
            selected={
              selectedIds.includes(targetId) ||
              selectedIds.includes(item.display.id)
            }
            entered={entered && item.display.id === enteredGroupId}
            drillGroupId={drillGroupId(
              document.nodes,
              item.display.id,
              enteredGroupId
            )}
            onSelect={onSelect}
            onEnterGroup={onEnterGroup}
            onChangeNode={(id, patch) =>
              changeDisplayedNode(id, patch, item.repeat)
            }
            onNudgeSelection={onNudgeSelection}
            onGestureStart={onGestureStart}
            onGestureEnd={onGestureEnd}
            pointToMm={sheetPoint}
            onDragChange={(active) =>
              setDraggingId(active ? item.display.id : null)
            }
          />
        )
      })}
    </div>
  )
}
