import { useEffect, useSyncExternalStore } from "react"

import { contributions } from "./contributions"
import type { ContributionSnapshot, RemoteContributions } from "./types"

function subscribe(onStoreChange: () => void) {
  return contributions.subscribe(onStoreChange)
}

function getSnapshot(): ContributionSnapshot {
  return contributions.getSnapshot()
}

export function useContributions(): ContributionSnapshot {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot)
}

export function useActivityBarItems() {
  return useContributions().activityBar
}

export function useTopBarItems() {
  return useContributions().topBar
}

export function useStatusBarItems() {
  return useContributions().statusBar
}

/**
 * Items a page adds to the shell while it is open. Pass a constant, with a
 * `remoteId` of its own so leaving the page removes only these.
 */
export function usePageContributions(contrib: RemoteContributions) {
  useEffect(() => {
    contributions.register(contrib)
    return () => contributions.unregister(contrib.remoteId)
  }, [contrib])
}
