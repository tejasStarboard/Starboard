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
 * Source of truth for federated remotes under remotes/.
 * `pnpm gen:remote` (turbo gen remote) appends entries here.
 */
export const remotes = [
  {
    name: "quotes-mfe",
    basepath: "/quotes",
    varName: "VITE_REMOTE_QUOTES_MFE_URL",
    defaultEntry: true,
  },
  {
    name: "settings-mfe",
    basepath: "/settings",
    varName: "VITE_REMOTE_SETTINGS_MFE_URL",
  },
  {
    name: "rate-management-mfe",
    basepath: "/rate-management",
    varName: "VITE_REMOTE_RATE_MANAGEMENT_MFE_URL",
  },
  {
    name: "crm-mfe",
    basepath: "/crm",
    varName: "VITE_REMOTE_CRM_MFE_URL",
  },
  {
    name: "os-mfe",
    basepath: "/os",
    varName: "VITE_REMOTE_OS_MFE_URL",
  },
  // <turbo-gen:remotes>
] as const satisfies readonly RemoteManifestEntry[]

export type RemoteName = (typeof remotes)[number]["name"]

/** Remote that owns the shell entry redirect from `/`. */
export function getDefaultEntryRemote(): (typeof remotes)[number] {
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
  const entry = marked[0] ?? remotes[0]
  if (!entry) {
    throw new Error("[shell] remotes.manifest.ts has no remotes to enter")
  }
  return entry
}
