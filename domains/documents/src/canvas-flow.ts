import type { CanvasDocument, CanvasNode } from "./canvas-types"

export const PAGE_WIDTH_MM = 210
export const PAGE_HEIGHT_MM = 297
export const PAGE_MARGIN_MM = 14

export function pageIndexForY(y: number): number {
  return Math.max(0, Math.floor(Math.max(0, y) / PAGE_HEIGHT_MM))
}

export function localPageY(y: number): number {
  return y - pageIndexForY(y) * PAGE_HEIGHT_MM
}

export function continuousPageY(page: number, y: number): number {
  return (Math.max(1, page) - 1) * PAGE_HEIGHT_MM + y
}

export function pageForY(y: number): number {
  return pageIndexForY(y) + 1
}

function usesPagedCoordinates(nodes: CanvasNode[]): boolean {
  const flowing = nodes.filter((node) => node.repeat !== "every-page")
  return (
    flowing.some((node) => node.page > 1) &&
    flowing.every((node) => node.y < PAGE_HEIGHT_MM)
  )
}

function withDerivedPage(node: CanvasNode): CanvasNode {
  if (node.repeat === "every-page") return { ...node, page: 1 }
  return { ...node, page: pageForY(node.y) }
}

export function migrateCanvasDocument(
  document: CanvasDocument
): CanvasDocument {
  const nodes = usesPagedCoordinates(document.nodes)
    ? document.nodes.map((node) => {
        if (node.repeat === "every-page") return { ...node, page: 1 }
        const y = continuousPageY(node.page, node.y)
        return { ...node, y, page: pageForY(y) }
      })
    : document.nodes.map(withDerivedPage)
  return { ...document, nodes }
}

export function canvasPageCount(nodes: CanvasNode[]): number {
  const flowing = nodes.filter(
    (node) => node.repeat !== "every-page" && node.kind !== "group"
  )
  const bottom = flowing.reduce(
    (max, node) => Math.max(max, node.y + node.h),
    PAGE_HEIGHT_MM
  )
  return Math.max(1, Math.ceil(bottom / PAGE_HEIGHT_MM))
}
