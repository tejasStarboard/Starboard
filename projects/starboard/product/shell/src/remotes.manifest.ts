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
  {
    name: "settings-mfe",
    basepath: "/settings",
    varName: "VITE_REMOTE_SETTINGS_MFE_URL",
  },
  {
    name: "contract-mfe",
    basepath: "/contracts",
    varName: "VITE_REMOTE_CONTRACT_MFE_URL",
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
  {
    name: "network-mfe",
    basepath: "/network",
    varName: "VITE_REMOTE_NETWORK_MFE_URL",
  },
  {
    name: "billing-mfe",
    basepath: "/billing",
    varName: "VITE_REMOTE_BILLING_MFE_URL",
  },
  {
    name: "analytics-mfe",
    basepath: "/analytics",
    varName: "VITE_REMOTE_ANALYTICS_MFE_URL",
  },
  {
    name: "templates-mfe",
    basepath: "/templates",
    varName: "VITE_REMOTE_TEMPLATES_MFE_URL",
  },
  {
    name: "bookings-mfe",
    basepath: "/bookings",
    varName: "VITE_REMOTE_BOOKINGS_MFE_URL",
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

/** Old desk URLs before the Contracts rename. */
export function legacyAppRedirect(
  app: string,
  splat?: string
): string | null {
  if (app !== "catalog") return null
  const path = (splat ?? "").replace(/^\/+|\/+$/g, "")
  if (!path) return "/contracts/search"
  if (path === "contracts") return "/contracts"
  const match = /^contracts\/([^/]+)$/.exec(path)
  if (match) return `/contracts/${match[1]}`
  return "/contracts/search"
}
