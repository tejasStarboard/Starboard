import { loadRemoteContributions } from "@/lib/load-remote"
import { remotes } from "@/remotes.manifest"

export async function bootstrapRemoteContributions() {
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
