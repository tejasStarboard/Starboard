export type RemoteManifestEntry = {
  name: string
  basepath: string
  varName: `VITE_REMOTE_${string}_URL`
  defaultEntry?: boolean
}

export const remotes = [
  {
    name: "quotes-mfe",
    basepath: "/quotes",
    varName: "VITE_REMOTE_QUOTES_MFE_URL",
    defaultEntry: true,
  },
] as const satisfies readonly RemoteManifestEntry[]

export type RemoteName = (typeof remotes)[number]["name"]

export function getDefaultEntryRemote(): (typeof remotes)[number] | null {
  return remotes[0] ?? null
}
