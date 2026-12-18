import { loadRemoteContributions } from "@/lib/load-remote"
import { remotes } from "@/remotes.manifest"

/** Load each remote's contribution module so chrome slots fill early. */
export async function bootstrapRemoteContributions() {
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
