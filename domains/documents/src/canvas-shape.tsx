import type { CSSProperties } from "react"

import {
  resolvedNodeStyle,
  type CanvasNode,
  type NodeStyle,
} from "./canvas-types"

function dashArray(style: NodeStyle): string | undefined {
  if (style.strokeStyle === "dashed") {
    return `${Math.max(style.strokeWidth, 1) * 3} ${Math.max(style.strokeWidth, 1) * 2}`
  }
  if (style.strokeStyle === "dotted") {
    return `${Math.max(style.strokeWidth, 1)} ${Math.max(style.strokeWidth, 1) * 2}`
  }
  return undefined
}

function cornerRadii(style: NodeStyle) {
  if (style.radiusLinked) {
    const radius = Math.max(style.radius, 0)
    return { tl: radius, tr: radius, br: radius, bl: radius }
  }
  return {
    tl: Math.max(style.radiusTopLeft, 0),
    tr: Math.max(style.radiusTopRight, 0),
    br: Math.max(style.radiusBottomRight, 0),
    bl: Math.max(style.radiusBottomLeft, 0),
  }
}

function roundedRectPath(
  w: number,
  h: number,
  radii: { tl: number; tr: number; br: number; bl: number }
) {
  const max = Math.min(w, h) / 2
  const tl = Math.min(radii.tl, max)
  const tr = Math.min(radii.tr, max)
  const br = Math.min(radii.br, max)
  const bl = Math.min(radii.bl, max)
  return [
    `M ${tl} 0`,
    `H ${w - tr}`,
    `Q ${w} 0 ${w} ${tr}`,
    `V ${h - br}`,
    `Q ${w} ${h} ${w - br} ${h}`,
    `H ${bl}`,
    `Q 0 ${h} 0 ${h - bl}`,
    `V ${tl}`,
    `Q 0 0 ${tl} 0`,
    "Z",
  ].join(" ")
}

function shapePaint(style: NodeStyle) {
  const fill = style.fill === "transparent" ? "none" : style.fill
  const stroke =
    style.strokeWidth > 0 && style.stroke !== "transparent"
      ? style.stroke
      : "none"
  return { fill, stroke }
}

function shapeTransform(node: CanvasNode): string | undefined {
  const parts: string[] = []
  if (node.rotation) parts.push(`rotate(${node.rotation}deg)`)
  if (node.flipX) parts.push("scaleX(-1)")
  if (node.flipY) parts.push("scaleY(-1)")
  return parts.length ? parts.join(" ") : undefined
}

export function CanvasShapeView({ node }: { node: CanvasNode }) {
  const style = resolvedNodeStyle(node.style)
  const paint = shapePaint(style)
  const height = Math.max(node.h, node.shape === "line" ? 0.4 : 0.1)
  const width = style.strokeWidth
  const align = node.shape === "line" ? "center" : style.strokeAlign
  const drawnWidth =
    align === "center" || paint.stroke === "none" ? width : width * 2
  const shadow =
    style.shadowBlur > 0 || style.shadowX !== 0 || style.shadowY !== 0
      ? `drop-shadow(${style.shadowX}px ${style.shadowY}px ${style.shadowBlur}px ${style.shadowColor})`
      : undefined
  const box: CSSProperties = {
    position: "absolute",
    left: `${node.x}mm`,
    top: `${node.y}mm`,
    width: `${node.w}mm`,
    height: `${height}mm`,
    overflow: "visible",
    opacity: Math.min(Math.max(style.opacity, 0), 100) / 100,
    transform: shapeTransform(node),
    transformOrigin: "center center",
    mixBlendMode: style.blendMode === "normal" ? undefined : style.blendMode,
    filter: shadow,
  }

  return (
    <div style={box}>
      <svg
        width="100%"
        height="100%"
        viewBox={`0 0 ${Math.max(node.w, 0.1)} ${height}`}
        preserveAspectRatio="none"
        style={{ display: "block", overflow: "visible" }}
      >
        {align === "inside" ? (
          <defs>
            <clipPath id={`clip-${node.id}`}>
              <ShapePath node={node} style={style} height={height} />
            </clipPath>
          </defs>
        ) : null}
        {node.shape === "line" ? (
          paint.stroke === "none" ? null : (
            <line
              x1="0"
              y1={height / 2}
              x2={node.w}
              y2={height / 2}
              stroke={paint.stroke}
              strokeWidth={Math.max(drawnWidth, 1)}
              strokeDasharray={dashArray(style)}
              strokeLinecap={style.strokeCap}
              vectorEffect="non-scaling-stroke"
            />
          )
        ) : (
          <>
            {align === "outside" && paint.stroke !== "none" ? (
              <ShapePath
                node={node}
                style={style}
                height={height}
                fill="none"
                stroke={paint.stroke}
                strokeWidth={drawnWidth}
              />
            ) : null}
            <ShapePath
              node={node}
              style={style}
              height={height}
              fill={paint.fill}
              stroke={
                align === "outside" || paint.stroke === "none"
                  ? "none"
                  : paint.stroke
              }
              strokeWidth={drawnWidth}
              clip={align === "inside" ? `url(#clip-${node.id})` : undefined}
            />
          </>
        )}
      </svg>
    </div>
  )
}

function ShapePath({
  node,
  style,
  height,
  fill = "none",
  stroke = "none",
  strokeWidth = 0,
  clip,
}: {
  node: CanvasNode
  style: NodeStyle
  height: number
  fill?: string
  stroke?: string
  strokeWidth?: number
  clip?: string
}) {
  const common = {
    fill,
    stroke,
    strokeWidth,
    strokeDasharray: dashArray(style),
    strokeLinejoin: "round" as const,
    vectorEffect: "non-scaling-stroke" as const,
    clipPath: clip,
  }
  if (node.shape === "ellipse") {
    return (
      <ellipse
        cx={node.w / 2}
        cy={height / 2}
        rx={node.w / 2}
        ry={height / 2}
        {...common}
      />
    )
  }
  return (
    <path d={roundedRectPath(node.w, height, cornerRadii(style))} {...common} />
  )
}
