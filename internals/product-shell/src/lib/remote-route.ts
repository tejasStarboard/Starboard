import { remotes, type RemoteName } from "@shell-host/remotes.manifest"

/** Match a first URL segment (`quotes`) to a federated remote. */
export function remoteForApp(
  app: string
): { name: RemoteName; basepath: string } | null {
  const basepath = `/${app}`
  const remote = remotes.find((entry) => entry.basepath === basepath)
  if (!remote) return null
  return { name: remote.name, basepath: remote.basepath }
}
