export type RemoteManifestEntry = {
  name: string
  basepath: string
  varName: `VITE_REMOTE_${string}_URL`
  /**
   * When true, shell `/` redirects to this remote's `basepath`.
   * Set on exactly one remote.
   */
  defaultEntry?: boolean
}

/**
 * Source of truth for federated remotes under this project's product/ (siblings of shell/).
 * `pnpm gen:remote` (turbo gen remote) appends entries here.
 */
export const remotes = [
  {
    name: "quotes-mfe",
    basepath: "/quotes",
    varName: "VITE_REMOTE_QUOTES_MFE_URL",
    defaultEntry: true,
  },
  // <turbo-gen:remotes>
] as const satisfies readonly RemoteManifestEntry[]

export type RemoteName = (typeof remotes)[number]["name"]

/** Remote that owns the shell entry redirect from `/`. Null when none registered. */
export function getDefaultEntryRemote(): (typeof remotes)[number] | null {
  const marked = remotes.filter(
    (
      remote
    ): remote is Extract<(typeof remotes)[number], { defaultEntry: true }> =>
      "defaultEntry" in remote && remote.defaultEntry === true
  )
  if (marked.length > 1) {
    console.warn(
      `[shell] multiple remotes set defaultEntry; using ${marked[0]!.name}`
    )
  }
  return marked[0] ?? remotes[0] ?? null
}
