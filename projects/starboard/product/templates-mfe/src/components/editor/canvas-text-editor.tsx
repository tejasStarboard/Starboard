import {
  resolvedNodeStyle,
  type CanvasNode,
  type NodeStyle,
} from "@workspace/documents"
import { useEffect, useRef } from "react"

import { CanvasTextToolbar } from "@/components/editor/canvas-text-toolbar"

export function CanvasTextEditor({
  node,
  onChange,
  onStyleChange,
  onDone,
  onGestureStart,
  onGestureEnd,
}: {
  node: CanvasNode
  onChange: (text: string) => void
  onStyleChange: (patch: Partial<NodeStyle>) => void
  onDone: () => void
  onGestureStart?: () => void
  onGestureEnd?: () => void
}) {
  const ref = useRef<HTMLDivElement>(null)
  const toolbarRef = useRef<HTMLDivElement>(null)
  const anchorRef = useRef<HTMLElement | null>(null)
  const style = resolvedNodeStyle(node.style)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    anchorRef.current = el.parentElement
    el.innerText = node.text ?? ""
    el.focus()
    const range = document.createRange()
    range.selectNodeContents(el)
    range.collapse(false)
    const selection = window.getSelection()
    selection?.removeAllRanges()
    selection?.addRange(range)
  }, [])

  useEffect(() => {
    const el = ref.current
    if (!el || document.activeElement === el) return
    if (el.innerText !== (node.text ?? "")) el.innerText = node.text ?? ""
  }, [node.text])

  function finishIfIdle() {
    window.setTimeout(() => {
      const active = document.activeElement
      if (
        ref.current &&
        (active === ref.current || ref.current.contains(active))
      ) {
        return
      }
      if (toolbarRef.current?.contains(active)) return
      onDone()
    }, 0)
  }

  return (
    <>
      <div
        ref={(el) => {
          ref.current = el
          anchorRef.current = el?.parentElement ?? null
        }}
        role="textbox"
        aria-label="Text"
        aria-multiline="true"
        contentEditable="plaintext-only"
        suppressContentEditableWarning
        className="h-full w-full overflow-auto outline-none select-text"
        style={{
          fontFamily: style.fontFamily,
          fontSize: `${style.fontSize}px`,
          fontWeight: style.fontWeight,
          color: style.color,
          textAlign: style.align,
          whiteSpace: "pre-wrap",
          lineHeight: 1.35,
          background: style.fill === "transparent" ? undefined : style.fill,
        }}
        onPointerDown={(event) => event.stopPropagation()}
        onClick={(event) => event.stopPropagation()}
        onInput={(event) => onChange(event.currentTarget.innerText)}
        onBlur={finishIfIdle}
        onKeyDown={(event) => {
          if (event.key === "Escape") {
            event.preventDefault()
            event.currentTarget.blur()
          }
        }}
      />
      <CanvasTextToolbar
        anchorRef={anchorRef}
        toolbarRef={toolbarRef}
        style={node.style}
        onStyleChange={(patch) => {
          onStyleChange(patch)
          ref.current?.focus()
        }}
        onGestureStart={onGestureStart}
        onGestureEnd={onGestureEnd}
      />
    </>
  )
}
