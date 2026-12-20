import type { DocumentPage } from "./types"
import { A4_PAGE } from "./types"

export const PACK_KINDS = ["quote", "booking"] as const
export type DocumentPackKind = (typeof PACK_KINDS)[number]

export const CANVAS_NODE_KINDS = [
  "text",
  "image",
  "shape",
  "variable",
  "section",
  "group",
] as const
export type CanvasNodeKind = (typeof CANVAS_NODE_KINDS)[number]

export const CANVAS_SHAPES = ["rect", "line", "ellipse"] as const
export type CanvasShape = (typeof CANVAS_SHAPES)[number]

export const VALUE_FORMATS = ["text", "money", "date"] as const
export type ValueFormat = (typeof VALUE_FORMATS)[number]

export const STROKE_STYLES = ["solid", "dashed", "dotted"] as const
export type StrokeStyle = (typeof STROKE_STYLES)[number]

export const STROKE_ALIGNS = ["inside", "center", "outside"] as const
export type StrokeAlign = (typeof STROKE_ALIGNS)[number]

export const STROKE_CAPS = ["butt", "round", "square"] as const
export type StrokeCap = (typeof STROKE_CAPS)[number]

export const BLEND_MODES = [
  "normal",
  "multiply",
  "screen",
  "overlay",
  "darken",
  "lighten",
] as const
export type BlendMode = (typeof BLEND_MODES)[number]

export type NodeAlign = "left" | "center" | "right"

export type NodeStyle = {
  fontFamily: string
  fontSize: number
  fontWeight: number
  color: string
  align: NodeAlign
  fill: string
  stroke: string
  strokeWidth: number
  radius: number
  opacity: number
  strokeStyle: StrokeStyle
  strokeAlign: StrokeAlign
  strokeCap: StrokeCap
  radiusLinked: boolean
  radiusTopLeft: number
  radiusTopRight: number
  radiusBottomRight: number
  radiusBottomLeft: number
  shadowX: number
  shadowY: number
  shadowBlur: number
  shadowColor: string
  blendMode: BlendMode
}

export type CanvasNode = {
  id: string
  kind: CanvasNodeKind
  page: number
  parentId?: string
  x: number
  y: number
  w: number
  h: number
  repeat: "none" | "every-page"
  rotation?: number
  flipX?: boolean
  flipY?: boolean
  style: NodeStyle
  text?: string
  src?: string
  imageSource?: "url" | "company_logo"
  shape?: CanvasShape
  connectorId?: string
  showLabel?: boolean
  format?: ValueFormat
  placeholder?: string
  sectionId?: string
}

export type CanvasDocument = {
  page: DocumentPage
  layout: "canvas"
  nodes: CanvasNode[]
}

export type SectionDocument = {
  collectionKey: string
  headerHeight: number
  rowHeight: number
  header: CanvasNode[]
  row: CanvasNode[]
}

export type DocumentSection = {
  id: string
  orgId: string
  packKind: DocumentPackKind
  packId: string
  collectionKey: string
  name: string
  document: SectionDocument
  createdAt: string
  updatedAt: string
}

export const DEFAULT_NODE_STYLE: NodeStyle = {
  fontFamily: "ui-sans-serif, system-ui, sans-serif",
  fontSize: 11,
  fontWeight: 400,
  color: "#111111",
  align: "left",
  fill: "transparent",
  stroke: "transparent",
  strokeWidth: 0,
  radius: 0,
  opacity: 100,
  strokeStyle: "solid",
  strokeAlign: "center",
  strokeCap: "butt",
  radiusLinked: true,
  radiusTopLeft: 0,
  radiusTopRight: 0,
  radiusBottomRight: 0,
  radiusBottomLeft: 0,
  shadowX: 0,
  shadowY: 0,
  shadowBlur: 0,
  shadowColor: "transparent",
  blendMode: "normal",
}

export function resolvedNodeStyle(
  style: Partial<NodeStyle> | undefined
): NodeStyle {
  return { ...DEFAULT_NODE_STYLE, ...style }
}

export function emptyCanvasDocument(): CanvasDocument {
  return { page: A4_PAGE, layout: "canvas", nodes: [] }
}

export function isCanvasDocument(value: {
  layout?: string
  nodes?: unknown
}): value is CanvasDocument {
  return value.layout === "canvas" && Array.isArray(value.nodes)
}

export function newNodeId(prefix: string): string {
  return `${prefix}-${crypto.randomUUID().slice(0, 8)}`
}
