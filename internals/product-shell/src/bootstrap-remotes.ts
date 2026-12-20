import { contributions } from "@workspace/shell-kit"

import { fallbackActivityBar } from "@shell-host/fallback-nav"
import { loadRemoteContributions } from "@shell-host/load-remote"
import { remotes } from "@shell-host/remotes.manifest"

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

/** Load each remote's contribution module so chrome slots fill early. */
export async function bootstrapRemoteContributions() {
  registerFallbackNav()

  const results = await Promise.allSettled(
    remotes.map((remote) => loadRemoteContributions(remote.name))
  )

  for (const [index, result] of results.entries()) {
    if (result.status === "rejected") {
      console.warn(
        `[shell] failed to load contributions for ${remotes[index]?.name}`,
        result.reason
      )
    }
  }
}
