import { localPageY, migrateCanvasDocument, pageIndexForY } from "./canvas-flow"
import type {
  CanvasDocument,
  CanvasNode,
  SectionDocument,
} from "./canvas-types"
import { collectionRows } from "./resolve"
import type { BindableRecord } from "./types"

export type LaidOutNode = CanvasNode & {
  renderPage: number
  sectionRows?: Array<Record<string, unknown>>
  sectionSlice?: { start: number; end: number }
}

const PAGE_BOTTOM = 286
const PAGE_TOP = 28

export function sectionHeight(
  section: SectionDocument,
  rowCount: number
): number {
  return section.headerHeight + Math.max(rowCount, 1) * section.rowHeight
}

export function layoutCanvasPages(
  document: CanvasDocument,
  sections: Record<string, SectionDocument>,
  record: BindableRecord
): LaidOutNode[][] {
  const migrated = migrateCanvasDocument(document)
  const pages: LaidOutNode[][] = [[]]
  const repeating = migrated.nodes.filter(
    (node) => node.repeat === "every-page" && node.kind !== "group"
  )
  const flowing = migrated.nodes
    .filter((node) => node.repeat !== "every-page" && node.kind !== "group")
    .slice()
    .sort((a, b) => a.y - b.y || a.x - b.x)

  function ensurePage(index: number) {
    while (pages.length <= index) pages.push([])
  }

  for (const node of flowing) {
    if (node.kind !== "section" || !node.sectionId) {
      const pageIndex = pageIndexForY(node.y)
      ensurePage(pageIndex)
      pages[pageIndex]!.push({
        ...node,
        page: pageIndex + 1,
        y: localPageY(node.y),
        renderPage: pageIndex + 1,
      })
      continue
    }
    const section = sections[node.sectionId]
    const rows = section ? collectionRows(record, section.collectionKey) : []
    const rowHeight = section?.rowHeight ?? 10
    const headerHeight = section?.headerHeight ?? 10
    let remaining = rows.length === 0 ? [null] : rows
    let start = 0
    let pageIndex = pageIndexForY(node.y)
    let y = localPageY(node.y)
    while (remaining.length > 0) {
      ensurePage(pageIndex)
      const available = PAGE_BOTTOM - y
      const fitRows = Math.max(
        1,
        Math.floor((available - headerHeight) / rowHeight)
      )
      const take = Math.min(fitRows, remaining.length)
      const sliceRows = rows.length === 0 ? [] : rows.slice(start, start + take)
      const height = headerHeight + Math.max(sliceRows.length, 1) * rowHeight
      pages[pageIndex]!.push({
        ...node,
        y,
        h: height,
        renderPage: pageIndex + 1,
        sectionRows: sliceRows,
        sectionSlice: { start, end: start + sliceRows.length },
      })
      remaining = remaining.slice(take)
      start += take
      if (remaining.length > 0) {
        pageIndex += 1
        y = PAGE_TOP
      }
    }
  }

  return pages.map((pageNodes, index) => [
    ...repeating.map((node) => ({ ...node, renderPage: index + 1 })),
    ...pageNodes,
  ])
}
