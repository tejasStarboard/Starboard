import {
  localPageY,
  pageForY,
  refreshGroupBounds,
  type CanvasDocument,
  type CanvasNode,
} from "@workspace/documents"

export function patchCanvasNode(
  document: CanvasDocument,
  id: string,
  patch: Partial<CanvasNode>
): CanvasDocument {
  return {
    ...document,
    nodes: refreshGroupBounds(
      document.nodes.map((node) => {
        if (node.id !== id) return node
        const next = { ...node, ...patch }
        if (patch.repeat === "every-page") {
          next.y = localPageY(node.y)
          next.page = 1
          next.repeat = "every-page"
          return next
        }
        if (next.repeat === "every-page") {
          next.page = 1
          return next
        }
        next.y = Math.max(0, next.y)
        next.page = pageForY(next.y)
        return next
      })
    ),
  }
}
