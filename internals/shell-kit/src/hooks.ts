import { useSyncExternalStore } from "react"

import { contributions } from "./contributions"
import type { ContributionSnapshot } from "./types"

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
