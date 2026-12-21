import * as hostManifest from "@shell-host/remotes.manifest"
import { remotes, type RemoteName } from "@shell-host/remotes.manifest"

type LegacyAppRedirect = (app: string, splat?: string) => string | null

/** Match a first URL segment (`quotes`) to a federated remote. */
export function remoteForApp(
  app: string
): { name: RemoteName; basepath: string } | null {
  const basepath = `/${app}`
  const remote = remotes.find((entry) => entry.basepath === basepath)
  if (!remote) return null
  return { name: remote.name, basepath: remote.basepath }
}

/** Host-owned redirects for renamed desk URLs. */
export function legacyRedirectHref(app: string, splat?: string): string | null {
  const redirect = (hostManifest as { legacyAppRedirect?: LegacyAppRedirect })
    .legacyAppRedirect
  return redirect?.(app, splat) ?? null
}
