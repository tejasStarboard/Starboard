import { contributions } from "@workspace/shell-kit"

import { fallbackActivityBar } from "@/lib/fallback-nav"
import { loadRemoteContributions } from "@/lib/load-remote"
import { remotes } from "@/remotes.manifest"

let fallbackRegistered = false

/** Register host nav so remotes stay listed even if they fail to load. */
export function registerFallbackNav() {
  if (fallbackRegistered) return
  fallbackRegistered = true
  for (const item of fallbackActivityBar) {
    contributions.register({
      remoteId: item.id,
      activityBar: [item],
    })
  }
}

export async function bootstrapRemoteContributions() {
  registerFallbackNav()

  const results = await Promise.allSettled(
    remotes.map((remote) => loadRemoteContributions(remote.name))
  )

  for (const [index, result] of results.entries()) {
    if (result.status === "rejected") {
      console.warn(
        `[control-panel] failed to load contributions for ${remotes[index]?.name}`,
        result.reason
      )
    }
  }
}
