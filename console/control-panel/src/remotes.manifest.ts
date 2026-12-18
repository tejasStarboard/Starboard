export type RemoteManifestEntry = {
  name: string
  basepath: string
  varName: `VITE_REMOTE_${string}_URL`
  defaultEntry?: boolean
}

/** Federated remotes under console/ (siblings of control-panel/). */
export const remotes = [
  {
    name: "admin-mfe",
    basepath: "/admin",
    varName: "VITE_REMOTE_ADMIN_MFE_URL",
    defaultEntry: true,
  },
  {
    name: "feature-flags-mfe",
    basepath: "/feature-flags",
    varName: "VITE_REMOTE_FEATURE_FLAGS_MFE_URL",
  },
] as const satisfies readonly RemoteManifestEntry[]

export type RemoteName = (typeof remotes)[number]["name"]

export function getDefaultEntryRemote(): (typeof remotes)[number] {
  const marked = remotes.filter(
    (
      remote
    ): remote is Extract<(typeof remotes)[number], { defaultEntry: true }> =>
      "defaultEntry" in remote && remote.defaultEntry === true
  )
  const entry = marked[0] ?? remotes[0]
  if (!entry) {
    throw new Error("[control-panel] remotes.manifest.ts has no remotes")
  }
  return entry
}
