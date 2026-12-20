import { DEFAULT_NODE_STYLE, newNodeId, type CanvasNode } from "./canvas-types"
import { pageForY } from "./canvas-flow"

export type CanvasDirection = "left" | "right" | "up" | "down"

function byId(nodes: CanvasNode[]): Map<string, CanvasNode> {
  return new Map(nodes.map((node) => [node.id, node]))
}

export function ancestorChain(nodes: CanvasNode[], id: string): CanvasNode[] {
  const map = byId(nodes)
  const chain: CanvasNode[] = []
  let current = map.get(id)
  while (current) {
    chain.push(current)
    current = current.parentId ? map.get(current.parentId) : undefined
  }
  return chain
}

export function descendantIds(nodes: CanvasNode[], id: string): string[] {
  const ids: string[] = []
  const walk = (parentId: string) => {
    for (const node of nodes) {
      if (node.parentId !== parentId) continue
      ids.push(node.id)
      walk(node.id)
    }
  }
  walk(id)
  return ids
}

export function siblingNodes(
  nodes: CanvasNode[],
  parentId: string | null
): CanvasNode[] {
  return nodes.filter((node) => (node.parentId ?? null) === parentId)
}

export function selectableTarget(
  nodes: CanvasNode[],
  clickedId: string,
  enteredGroupId: string | null
): string {
  const chain = ancestorChain(nodes, clickedId)
  if (chain.length === 0) return clickedId
  if (!enteredGroupId) return chain[chain.length - 1]!.id
  const enteredIndex = chain.findIndex((node) => node.id === enteredGroupId)
  if (enteredIndex === -1) return chain[chain.length - 1]!.id
  if (clickedId === enteredGroupId) return enteredGroupId
  return chain[enteredIndex - 1]?.id ?? clickedId
}

export function unionBounds(nodes: CanvasNode[]): {
  x: number
  y: number
  w: number
  h: number
} {
  const left = Math.min(...nodes.map((node) => node.x))
  const top = Math.min(...nodes.map((node) => node.y))
  const right = Math.max(...nodes.map((node) => node.x + node.w))
  const bottom = Math.max(...nodes.map((node) => node.y + node.h))
  return {
    x: left,
    y: top,
    w: Math.max(1, right - left),
    h: Math.max(1, bottom - top),
  }
}

function groupDepth(nodes: CanvasNode[], id: string): number {
  return ancestorChain(nodes, id).length
}

export function refreshGroupBounds(nodes: CanvasNode[]): CanvasNode[] {
  const next = nodes.map((node) => ({ ...node }))
  const groups = next
    .filter((node) => node.kind === "group")
    .sort((a, b) => groupDepth(next, b.id) - groupDepth(next, a.id))
  for (const group of groups) {
    const kids = next.filter((node) => node.parentId === group.id)
    if (kids.length === 0) continue
    const box = unionBounds(kids)
    group.x = box.x
    group.y = box.y
    group.w = box.w
    group.h = box.h
    group.page = pageForY(box.y)
  }
  return next
}

export function moveNodeTree(
  nodes: CanvasNode[],
  ids: string[],
  dx: number,
  dy: number
): CanvasNode[] {
  const moving = new Set<string>()
  for (const id of ids) {
    moving.add(id)
    for (const childId of descendantIds(nodes, id)) moving.add(childId)
  }
  return refreshGroupBounds(
    nodes.map((node) =>
      moving.has(node.id)
        ? { ...node, x: Math.max(0, node.x + dx), y: Math.max(0, node.y + dy) }
        : node
    )
  )
}

export function groupSelectedNodes(
  nodes: CanvasNode[],
  ids: string[]
): { nodes: CanvasNode[]; groupId: string } | null {
  const selected = nodes.filter((node) => ids.includes(node.id))
  if (selected.length < 2) return null
  const parentId = selected[0]?.parentId ?? null
  if (selected.some((node) => (node.parentId ?? null) !== parentId)) return null
  const box = unionBounds(selected)
  const group: CanvasNode = {
    id: newNodeId("group"),
    kind: "group",
    page: pageForY(box.y),
    parentId: parentId ?? undefined,
    x: box.x,
    y: box.y,
    w: box.w,
    h: box.h,
    repeat: "none",
    rotation: 0,
    style: {
      ...DEFAULT_NODE_STYLE,
      fill: "transparent",
      stroke: "transparent",
    },
  }
  const selectedIds = new Set(selected.map((node) => node.id))
  return {
    groupId: group.id,
    nodes: refreshGroupBounds([
      ...nodes.map((node) =>
        selectedIds.has(node.id) ? { ...node, parentId: group.id } : node
      ),
      group,
    ]),
  }
}

export function ungroupNode(
  nodes: CanvasNode[],
  groupId: string
): CanvasNode[] {
  const group = nodes.find(
    (node) => node.id === groupId && node.kind === "group"
  )
  if (!group) return nodes
  return refreshGroupBounds(
    nodes
      .filter((node) => node.id !== groupId)
      .map((node) =>
        node.parentId === groupId ? { ...node, parentId: group.parentId } : node
      )
  )
}

export function deleteNodeTrees(
  nodes: CanvasNode[],
  ids: string[]
): CanvasNode[] {
  const removing = new Set<string>()
  for (const id of ids) {
    removing.add(id)
    for (const childId of descendantIds(nodes, id)) removing.add(childId)
  }
  return refreshGroupBounds(nodes.filter((node) => !removing.has(node.id)))
}

export function nextNodeInDirection(
  nodes: CanvasNode[],
  currentId: string | null,
  direction: CanvasDirection,
  parentId: string | null
): string | null {
  const siblings = siblingNodes(nodes, parentId)
  if (siblings.length === 0) return null
  if (!currentId) {
    return (
      siblings.slice().sort((a, b) => a.y - b.y || a.x - b.x)[0]?.id ?? null
    )
  }
  const current = siblings.find((node) => node.id === currentId)
  if (!current) return siblings[0]?.id ?? null
  const origin = {
    x: current.x + current.w / 2,
    y: current.y + current.h / 2,
  }
  let best: { id: string; score: number } | null = null
  for (const node of siblings) {
    if (node.id === current.id) continue
    const point = { x: node.x + node.w / 2, y: node.y + node.h / 2 }
    const dx = point.x - origin.x
    const dy = point.y - origin.y
    const primary =
      direction === "left"
        ? -dx
        : direction === "right"
          ? dx
          : direction === "up"
            ? -dy
            : dy
    if (primary <= 0) continue
    const cross =
      direction === "left" || direction === "right"
        ? Math.abs(dy)
        : Math.abs(dx)
    const score = primary + cross * 2
    if (!best || score < best.score) best = { id: node.id, score }
  }
  return best?.id ?? current.id
}
