import { useEffect, useRef, useState } from "react"

const HISTORY_LIMIT = 100

function clone<T>(value: T): T {
  return structuredClone(value)
}

function same<T>(left: T, right: T) {
  return JSON.stringify(left) === JSON.stringify(right)
}

function allowsNativeUndo(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) return false
  if (target.isContentEditable || target.closest("[contenteditable]")) {
    return false
  }
  const field =
    target.tagName === "INPUT" ||
    target.tagName === "TEXTAREA" ||
    target.tagName === "SELECT" ||
    Boolean(target.closest("[role='combobox']"))
  if (!field) return false
  return !target.closest("[data-editor-history]")
}

export function useDocumentHistory<T>(source: T | null, resetKey: string) {
  const sourceRef = useRef(source)
  sourceRef.current = source
  const presentRef = useRef<T | null>(null)
  const pastRef = useRef<T[]>([])
  const futureRef = useRef<T[]>([])
  const gestureRef = useRef(false)
  const gestureRecordedRef = useRef(false)
  const [, setTick] = useState(0)

  useEffect(() => {
    presentRef.current = null
    pastRef.current = []
    futureRef.current = []
    gestureRef.current = false
    gestureRecordedRef.current = false
    setTick((tick) => tick + 1)
  }, [resetKey])

  function current() {
    return presentRef.current ?? sourceRef.current
  }

  function bump() {
    setTick((tick) => tick + 1)
  }

  function beginGesture() {
    gestureRef.current = true
    gestureRecordedRef.current = false
  }

  function endGesture() {
    gestureRef.current = false
    gestureRecordedRef.current = false
  }

  function commit(next: T) {
    const base = current()
    if (base && same(base, next)) return
    if (base && (!gestureRef.current || !gestureRecordedRef.current)) {
      pastRef.current = [...pastRef.current, clone(base)].slice(-HISTORY_LIMIT)
      if (gestureRef.current) gestureRecordedRef.current = true
    }
    futureRef.current = []
    presentRef.current = next
    bump()
  }

  function undo() {
    endGesture()
    const previous = pastRef.current.at(-1)
    const now = current()
    if (!previous || !now) return
    pastRef.current = pastRef.current.slice(0, -1)
    futureRef.current = [...futureRef.current, clone(now)]
    presentRef.current = previous
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur()
    }
    bump()
  }

  function redo() {
    endGesture()
    const next = futureRef.current.at(-1)
    const now = current()
    if (!next || !now) return
    futureRef.current = futureRef.current.slice(0, -1)
    pastRef.current = [...pastRef.current, clone(now)].slice(-HISTORY_LIMIT)
    presentRef.current = next
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur()
    }
    bump()
  }

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (!(event.metaKey || event.ctrlKey) || event.altKey) return
      if (allowsNativeUndo(event.target)) return
      const key = event.key.toLowerCase()
      if (key === "z" && !event.shiftKey) {
        event.preventDefault()
        undo()
        return
      }
      if (key === "y" || (key === "z" && event.shiftKey)) {
        event.preventDefault()
        redo()
      }
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  })

  return {
    document: presentRef.current ?? source,
    commit,
    beginGesture,
    endGesture,
    undo,
    redo,
  }
}
