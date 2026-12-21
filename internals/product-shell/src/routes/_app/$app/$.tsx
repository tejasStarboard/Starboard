import { createFileRoute, notFound, redirect } from "@tanstack/react-router"

import { RemoteMount } from "@/components/remote-mount"
import { legacyRedirectHref, remoteForApp } from "@/lib/remote-route"

export const Route = createFileRoute("/_app/$app/$")({
  beforeLoad: ({ params, location }) => {
    const href = legacyRedirectHref(params.app, params._splat)
    if (href) {
      throw redirect({
        href: `${href}${location.searchStr ?? ""}`,
      })
    }
    if (!remoteForApp(params.app)) throw notFound()
  },
  component: RemoteSplatRoute,
})

function RemoteSplatRoute() {
  const { app } = Route.useParams()
  const remote = remoteForApp(app)
  if (!remote) throw notFound()
  return <RemoteMount name={remote.name} basepath={remote.basepath} />
}
