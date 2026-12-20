import { pageForY } from "./canvas-flow"
import {
  DEFAULT_NODE_STYLE,
  newNodeId,
  type CanvasNode,
  type CanvasNodeKind,
  type CanvasShape,
} from "./canvas-types"

export function createCanvasNode(
  kind: CanvasNodeKind,
  x: number,
  y: number,
  extras: Partial<CanvasNode> = {}
): CanvasNode {
  const size =
    kind === "shape"
      ? { w: 40, h: extras.shape === "line" ? 2 : 24 }
      : kind === "image"
        ? { w: 28, h: 20 }
        : kind === "section"
          ? { w: 182, h: 48 }
          : kind === "group"
            ? { w: 40, h: 24 }
            : { w: 70, h: 10 }
  return {
    id: newNodeId(kind),
    kind,
    page: extras.repeat === "every-page" ? 1 : pageForY(y),
    parentId: extras.parentId,
    x,
    y,
    w: extras.w ?? size.w,
    h: extras.h ?? size.h,
    repeat: extras.repeat ?? "none",
    rotation: extras.rotation ?? 0,
    style: { ...DEFAULT_NODE_STYLE, ...extras.style },
    text: extras.text ?? (kind === "text" ? "Text" : undefined),
    src: extras.src,
    imageSource:
      extras.imageSource ?? (kind === "image" ? "company_logo" : undefined),
    shape: extras.shape ?? (kind === "shape" ? "rect" : undefined),
    connectorId: extras.connectorId,
    showLabel: extras.showLabel ?? kind === "variable",
    format: extras.format ?? (kind === "variable" ? "text" : undefined),
    placeholder: extras.placeholder ?? (kind === "variable" ? "—" : undefined),
    sectionId: extras.sectionId,
  }
}

export function createShapeNode(
  shape: CanvasShape,
  x: number,
  y: number
): CanvasNode {
  return createCanvasNode("shape", x, y, {
    shape,
    style: {
      ...DEFAULT_NODE_STYLE,
      fill: shape === "line" ? "transparent" : "#f4f4f5",
      stroke: "#111111",
      strokeWidth: 1,
    },
  })
}
