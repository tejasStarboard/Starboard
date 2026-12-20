import {
  deleteNodeTrees,
  groupSelectedNodes,
  moveNodeTree,
  refreshGroupBounds,
  selectableTarget,
  ungroupNode,
  type CanvasDocument,
  type CanvasNode,
} from "@workspace/documents"
import { useEffect, useState } from "react"

function isTypingTarget(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) return false
  return (
    target.isContentEditable ||
    target.tagName === "INPUT" ||
    target.tagName === "TEXTAREA" ||
    target.tagName === "SELECT"
  )
}

const PX_MM = 25.4 / 96

function nudgeForKey(
  key: string,
  shift: boolean
): { dx: number; dy: number } | null {
  const step = (shift ? 10 : 1) * PX_MM
  if (key === "ArrowLeft") return { dx: -step, dy: 0 }
  if (key === "ArrowRight") return { dx: step, dy: 0 }
  if (key === "ArrowUp") return { dx: 0, dy: -step }
  if (key === "ArrowDown") return { dx: 0, dy: step }
  return null
}

export function useTemplateSelection({
  document,
  onDocument,
  beginGesture,
  endGesture,
}: {
  document: CanvasDocument | null
  onDocument: (next: CanvasDocument) => void
  beginGesture: () => void
  endGesture: () => void
}) {
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const [enteredGroupId, setEnteredGroupId] = useState<string | null>(null)

  const selectedNodes =
    document?.nodes.filter((node) => selectedIds.includes(node.id)) ?? []

  function selectNode(id: string | null, shift = false) {
    if (!document || id == null) {
      setSelectedIds([])
      setEnteredGroupId(null)
      return
    }
    const target = selectableTarget(document.nodes, id, enteredGroupId)
    setSelectedIds((current) => {
      if (!shift) return [target]
      return current.includes(target)
        ? current.filter((item) => item !== target)
        : [...current, target]
    })
  }

  function selectIds(ids: string[], additive = false) {
    setSelectedIds((current) => {
      if (!additive) return ids
      const next = new Set(current)
      for (const id of ids) next.add(id)
      return [...next]
    })
  }

  function enterGroup(groupId: string, clickedId?: string) {
    setEnteredGroupId(groupId)
    if (!document || !clickedId) {
      setSelectedIds([groupId])
      return
    }
    setSelectedIds([selectableTarget(document.nodes, clickedId, groupId)])
  }

  function exitGroup() {
    if (!enteredGroupId) {
      setSelectedIds([])
      return
    }
    setSelectedIds([enteredGroupId])
    const parent = document?.nodes.find((node) => node.id === enteredGroupId)
    setEnteredGroupId(parent?.parentId ?? null)
  }

  function patchNodes(nodes: CanvasNode[]) {
    if (!document) return
    onDocument({ ...document, nodes: refreshGroupBounds(nodes) })
  }

  function moveSelection(dx: number, dy: number) {
    if (!document || selectedIds.length === 0) return
    patchNodes(moveNodeTree(document.nodes, selectedIds, dx, dy))
  }

  function groupSelection() {
    if (!document) return
    const grouped = groupSelectedNodes(document.nodes, selectedIds)
    if (!grouped) return
    onDocument({ ...document, nodes: grouped.nodes })
    setSelectedIds([grouped.groupId])
    setEnteredGroupId(null)
  }

  function ungroupSelection() {
    if (!document) return
    const groupId =
      selectedNodes.length === 1 && selectedNodes[0]?.kind === "group"
        ? selectedNodes[0].id
        : enteredGroupId
    if (!groupId) return
    const next = ungroupNode(document.nodes, groupId)
    const childIds = document.nodes
      .filter((node) => node.parentId === groupId)
      .map((node) => node.id)
    onDocument({ ...document, nodes: next })
    setSelectedIds(childIds)
    setEnteredGroupId(
      document.nodes.find((node) => node.id === groupId)?.parentId ?? null
    )
  }

  function deleteSelection() {
    if (!document || selectedIds.length === 0) return
    onDocument({
      ...document,
      nodes: deleteNodeTrees(document.nodes, selectedIds),
    })
    setSelectedIds([])
  }

  useEffect(() => {
    if (!document) return
    const alive = new Set(document.nodes.map((node) => node.id))
    setSelectedIds((ids) => {
      const next = ids.filter((id) => alive.has(id))
      return next.length === ids.length ? ids : next
    })
    setEnteredGroupId((id) => (id && !alive.has(id) ? null : id))
  }, [document])

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (!document || isTypingTarget(event.target)) return
      const nudge = nudgeForKey(event.key, event.shiftKey)
      if (nudge) {
        if (selectedIds.length === 0) return
        event.preventDefault()
        if (!event.repeat) beginGesture()
        onDocument({
          ...document,
          nodes: moveNodeTree(document.nodes, selectedIds, nudge.dx, nudge.dy),
        })
        return
      }
      if (event.key === "Escape") {
        event.preventDefault()
        exitGroup()
        return
      }
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "g") {
        event.preventDefault()
        if (event.shiftKey) ungroupSelection()
        else groupSelection()
      }
    }
    function onKeyUp(event: KeyboardEvent) {
      if (event.key.startsWith("Arrow")) endGesture()
    }
    window.addEventListener("keydown", onKeyDown)
    window.addEventListener("keyup", onKeyUp)
    return () => {
      window.removeEventListener("keydown", onKeyDown)
      window.removeEventListener("keyup", onKeyUp)
    }
  })

  return {
    selectedIds,
    selectedNodes,
    enteredGroupId,
    selectNode,
    selectIds,
    enterGroup,
    exitGroup,
    moveSelection,
    groupSelection,
    ungroupSelection,
    deleteSelection,
    setSelectedIds,
  }
}
