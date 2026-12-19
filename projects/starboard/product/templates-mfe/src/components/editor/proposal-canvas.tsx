import type { PackCatalog } from "@workspace/quotes"
import {
  snapMm,
  type BindableRecord,
  type DocumentBlock,
  type LetterheadFields,
  type ProposalLetterhead,
  type ProposalModel,
} from "@workspace/documents"
import {
  isProposalVisual,
  ProposalPages,
  ProposalRoleView,
} from "@workspace/documents/proposal-view"
import { useRef } from "react"

import { BlockView } from "@/components/editor/block-view"

const PAGE_W = 210
const PAGE_H = 297

export function ProposalCanvas({
  blocks,
  pack,
  record,
  letterhead,
  model,
  company,
  selectedId,
  onSelect,
  onChangeBlock,
  onDropItem,
}: {
  blocks: DocumentBlock[]
  pack: PackCatalog
  record: BindableRecord
  letterhead: LetterheadFields
  model: ProposalModel
  company: ProposalLetterhead
  selectedId: string | null
  onSelect: (id: string | null) => void
  onChangeBlock: (id: string, patch: Partial<DocumentBlock>) => void
  onDropItem: (payload: string, page: number, x: number, y: number) => void
}) {
  function dropOnPage(
    page: number,
    event: {
      clientX: number
      clientY: number
      dataTransfer: DataTransfer | null
    }
  ) {
    const payload = event.dataTransfer?.getData("text/plain")
    if (!payload) return
    const pageEl = document.querySelector(`[data-proposal-page="${page}"]`)
    if (!(pageEl instanceof HTMLElement)) return
    const rect = pageEl.getBoundingClientRect()
    const x = snapMm(((event.clientX - rect.left) / rect.width) * PAGE_W)
    const y = snapMm(((event.clientY - rect.top) / rect.height) * PAGE_H)
    onDropItem(payload, page, x, y)
  }

  return (
    <ProposalPages
      blocks={blocks}
      onPageClick={() => onSelect(null)}
      onPageDrop={dropOnPage}
      renderBlock={(block, page) => (
        <CanvasBlock
          block={block}
          page={page}
          pack={pack}
          record={record}
          letterhead={letterhead}
          model={model}
          company={company}
          selected={selectedId === block.id}
          onSelect={onSelect}
          onChangeBlock={onChangeBlock}
          onDropItem={onDropItem}
        />
      )}
    />
  )
}

function CanvasBlock({
  block,
  page,
  pack,
  record,
  letterhead,
  model,
  company,
  selected,
  onSelect,
  onChangeBlock,
  onDropItem,
}: {
  block: DocumentBlock
  page: number
  pack: PackCatalog
  record: BindableRecord
  letterhead: LetterheadFields
  model: ProposalModel
  company: ProposalLetterhead
  selected: boolean
  onSelect: (id: string | null) => void
  onChangeBlock: (id: string, patch: Partial<DocumentBlock>) => void
  onDropItem: (payload: string, page: number, x: number, y: number) => void
}) {
  const drag = useRef<{ dx: number; dy: number } | null>(null)
  const nodeRef = useRef<HTMLDivElement>(null)

  function pointToMm(event: { clientX: number; clientY: number }) {
    const pageEl = nodeRef.current?.closest("[data-proposal-page]")
    if (!(pageEl instanceof HTMLElement)) return { x: block.x, y: block.y }
    const rect = pageEl.getBoundingClientRect()
    const x = ((event.clientX - rect.left) / rect.width) * PAGE_W
    const y = ((event.clientY - rect.top) / rect.height) * PAGE_H
    return { x: snapMm(x), y: snapMm(y) }
  }

  return (
    <div
      ref={nodeRef}
      className={`relative h-full w-full overflow-hidden border ${
        selected ? "border-sky-600" : "border-transparent hover:border-sky-300"
      } cursor-move`}
      onClick={(event) => {
        event.stopPropagation()
        onSelect(block.id)
      }}
      onPointerDown={(event) => {
        event.stopPropagation()
        onSelect(block.id)
        const point = pointToMm(event)
        drag.current = { dx: point.x - block.x, dy: point.y - block.y }
        event.currentTarget.setPointerCapture(event.pointerId)
      }}
      onPointerMove={(event) => {
        if (!drag.current) return
        const point = pointToMm(event)
        onChangeBlock(block.id, {
          page,
          x: snapMm(Math.max(0, point.x - drag.current.dx)),
          y: snapMm(Math.max(0, point.y - drag.current.dy)),
        })
      }}
      onPointerUp={() => {
        drag.current = null
      }}
      onDragOver={(event) => event.preventDefault()}
      onDrop={(event) => {
        event.preventDefault()
        event.stopPropagation()
        const payload = event.dataTransfer.getData("text/plain")
        if (!payload) return
        const point = pointToMm(event)
        onDropItem(payload, page, point.x, point.y)
      }}
    >
      {isProposalVisual(block) ? (
        <ProposalRoleView block={block} model={model} company={company} />
      ) : (
        <BlockView
          block={block}
          pack={pack}
          record={record}
          letterhead={letterhead}
        />
      )}
      {selected ? (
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
