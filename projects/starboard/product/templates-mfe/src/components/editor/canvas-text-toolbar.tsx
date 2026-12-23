import {
  MinusIcon,
  PlusIcon,
  TextAlignCenterIcon,
  TextAlignLeftIcon,
  TextAlignRightIcon,
  TextBIcon,
} from "@phosphor-icons/react"
import {
  resolvedNodeStyle,
  type NodeAlign,
  type NodeStyle,
} from "@workspace/documents"
import { Button } from "@workspace/ui/components/button"
import { Label } from "@workspace/ui/components/label"
import { Separator } from "@workspace/ui/components/separator"
import { useLayoutEffect, useState, type RefObject } from "react"
import { createPortal } from "react-dom"

const TOOLBAR_GAP = 8
const TOOLBAR_HEIGHT = 36

export function CanvasTextToolbar({
  anchorRef,
  toolbarRef,
  style,
  onStyleChange,
  onGestureStart,
  onGestureEnd,
}: {
  anchorRef: RefObject<HTMLElement | null>
  toolbarRef: RefObject<HTMLDivElement | null>
  style: Partial<NodeStyle> | undefined
  onStyleChange: (patch: Partial<NodeStyle>) => void
  onGestureStart?: () => void
  onGestureEnd?: () => void
}) {
  const resolved = resolvedNodeStyle(style)
  const [pos, setPos] = useState({ top: 0, left: 0 })

  useLayoutEffect(() => {
    const anchor = anchorRef.current
    if (!anchor) return

    function place() {
      const node = anchorRef.current
      const toolbar = toolbarRef.current
      if (!node) return
      const rect = node.getBoundingClientRect()
      const width = toolbar?.offsetWidth ?? 280
      const above = rect.top - TOOLBAR_HEIGHT - TOOLBAR_GAP
      const top = above >= TOOLBAR_GAP ? above : rect.bottom + TOOLBAR_GAP
      const left = Math.min(
        Math.max(TOOLBAR_GAP, rect.left),
        window.innerWidth - width - TOOLBAR_GAP
      )
      setPos({ top, left })
    }

    place()
    window.addEventListener("scroll", place, true)
    window.addEventListener("resize", place)
    return () => {
      window.removeEventListener("scroll", place, true)
      window.removeEventListener("resize", place)
    }
  }, [anchorRef, toolbarRef, resolved.fontSize, resolved.align])

  function setAlign(align: NodeAlign) {
    onStyleChange({ align })
  }

  return createPortal(
    <div
      ref={toolbarRef}
      role="toolbar"
      aria-label="Text formatting"
      data-editor-history=""
      className="fixed z-50 flex h-9 items-center gap-0.5 border bg-background px-1 shadow-md"
      style={{ top: pos.top, left: pos.left }}
      onPointerDown={(event) => event.stopPropagation()}
      onClick={(event) => event.stopPropagation()}
      onFocusCapture={() => onGestureStart?.()}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
          onGestureEnd?.()
        }
      }}
    >
      <Button
        type="button"
        size="icon-sm"
        variant="ghost"
        aria-label="Decrease font size"
        onMouseDown={(event) => event.preventDefault()}
        onClick={() =>
          onStyleChange({ fontSize: Math.max(6, resolved.fontSize - 1) })
        }
      >
        <MinusIcon />
      </Button>
      <input
        aria-label="Font size"
        type="number"
        min={6}
        max={96}
        value={resolved.fontSize}
        className="h-7 w-10 border bg-background text-center text-xs outline-none focus-visible:border-ring focus-visible:ring-1 focus-visible:ring-ring/50"
        onMouseDown={(event) => event.stopPropagation()}
        onChange={(event) =>
          onStyleChange({
            fontSize: Math.min(
              96,
              Math.max(6, Number(event.target.value) || 11)
            ),
          })
        }
      />
      <Button
        type="button"
        size="icon-sm"
        variant="ghost"
        aria-label="Increase font size"
        onMouseDown={(event) => event.preventDefault()}
        onClick={() =>
          onStyleChange({ fontSize: Math.min(96, resolved.fontSize + 1) })
        }
      >
        <PlusIcon />
      </Button>
      <Separator orientation="vertical" className="mx-0.5 h-5" />
      <Button
        type="button"
        size="icon-sm"
        variant={resolved.fontWeight >= 600 ? "secondary" : "ghost"}
        aria-label="Bold"
        aria-pressed={resolved.fontWeight >= 600}
        onMouseDown={(event) => event.preventDefault()}
        onClick={() =>
          onStyleChange({
            fontWeight: resolved.fontWeight >= 600 ? 400 : 700,
          })
        }
      >
        <TextBIcon />
      </Button>
      <Label className="relative flex size-7 cursor-pointer items-center justify-center">
        <span className="sr-only">Text color</span>
        <span
          className="size-3.5 border"
          style={{ background: resolved.color }}
        />
        <input
          aria-label="Text color"
          type="color"
          value={resolved.color}
          className="absolute inset-0 cursor-pointer opacity-0"
          onMouseDown={(event) => event.stopPropagation()}
          onChange={(event) => onStyleChange({ color: event.target.value })}
        />
      </Label>
      <Label className="relative flex size-7 cursor-pointer items-center justify-center">
        <span className="sr-only">Fill</span>
        <span
          className="size-3.5 border border-dashed"
          style={{
            background:
              resolved.fill === "transparent" ? "#ffffff" : resolved.fill,
          }}
        />
        <input
          aria-label="Fill"
          type="color"
          value={resolved.fill === "transparent" ? "#ffffff" : resolved.fill}
          className="absolute inset-0 cursor-pointer opacity-0"
          onMouseDown={(event) => event.stopPropagation()}
          onChange={(event) => onStyleChange({ fill: event.target.value })}
        />
      </Label>
      <Separator orientation="vertical" className="mx-0.5 h-5" />
      {(
        [
          ["left", "Align left", TextAlignLeftIcon],
          ["center", "Align center", TextAlignCenterIcon],
          ["right", "Align right", TextAlignRightIcon],
        ] as const
      ).map(([align, label, Icon]) => (
        <Button
          key={align}
          type="button"
          size="icon-sm"
          variant={resolved.align === align ? "secondary" : "ghost"}
          aria-label={label}
          aria-pressed={resolved.align === align}
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => setAlign(align)}
        >
          <Icon />
        </Button>
      ))}
    </div>,
    document.body
  )
}
