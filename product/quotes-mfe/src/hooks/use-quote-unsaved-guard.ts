import { useBlocker } from "@tanstack/react-router"
import { useRef } from "react"

export function useQuoteUnsavedGuard(isDirty: boolean) {
  const dirtyRef = useRef(isDirty)
  dirtyRef.current = isDirty

  return useBlocker({
    shouldBlockFn: () => dirtyRef.current,
    enableBeforeUnload: () => dirtyRef.current,
    withResolver: true,
  })
}

