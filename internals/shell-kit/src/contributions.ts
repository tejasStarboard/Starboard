import type {
  ActivityBarItem,
  ContributionSnapshot,
  RemoteContributions,
  StatusBarItem,
  TopBarItem,
} from "./types"

type Listener = () => void

function byOrder<T extends { order?: number; id: string }>(a: T, b: T) {
  return (a.order ?? 100) - (b.order ?? 100) || a.id.localeCompare(b.id)
}

const emptySnapshot: ContributionSnapshot = {
  activityBar: [],
  topBar: [],
  statusBar: [],
}

class ContributionRegistry {
  #byRemote = new Map<string, RemoteContributions>()
  #listeners = new Set<Listener>()
  #snapshot: ContributionSnapshot = emptySnapshot

  register(contrib: RemoteContributions) {
    this.#byRemote.set(contrib.remoteId, contrib)
    this.#rebuild()
    this.#emit()
  }

  unregister(remoteId: string) {
    if (this.#byRemote.delete(remoteId)) {
      this.#rebuild()
      this.#emit()
    }
  }

  getSnapshot(): ContributionSnapshot {
    return this.#snapshot
  }

  subscribe(listener: Listener) {
    this.#listeners.add(listener)
    return () => {
      this.#listeners.delete(listener)
    }
  }

  #rebuild() {
    const activityBar: ActivityBarItem[] = []
    const topBar: TopBarItem[] = []
    const statusBar: StatusBarItem[] = []

    for (const contrib of this.#byRemote.values()) {
      if (contrib.activityBar) activityBar.push(...contrib.activityBar)
      if (contrib.topBar) topBar.push(...contrib.topBar)
      if (contrib.statusBar) statusBar.push(...contrib.statusBar)
    }

    this.#snapshot = {
      activityBar: activityBar.sort(byOrder),
      topBar: topBar.sort(byOrder),
      statusBar: statusBar.sort(byOrder),
    }
  }

  #emit() {
    for (const listener of this.#listeners) {
      listener()
    }
  }
}

/** Singleton shared across shell + remotes via Module Federation. */
export const contributions = new ContributionRegistry()
