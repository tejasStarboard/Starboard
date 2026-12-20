import { migrateCanvasDocument } from "./canvas-flow"
import {
  emptyCanvasDocument,
  isCanvasDocument,
  type CanvasDocument,
} from "./canvas-types"
import type { TemplateDocument } from "./types"
import { A4_PAGE } from "./types"

export function asCanvasDocument(document: TemplateDocument): CanvasDocument {
  if (isCanvasDocument(document) && document.nodes) {
    return migrateCanvasDocument({
      page: document.page ?? A4_PAGE,
      layout: "canvas",
      nodes: document.nodes,
    })
  }
  if (Array.isArray(document.nodes)) {
    return migrateCanvasDocument({
      page: document.page ?? A4_PAGE,
      layout: "canvas",
      nodes: document.nodes,
    })
  }
  return emptyCanvasDocument()
}

export function canvasTemplateDocument(
  document: CanvasDocument
): TemplateDocument {
  return {
    page: document.page,
    layout: "canvas",
    blocks: [],
    nodes: document.nodes,
  }
}
