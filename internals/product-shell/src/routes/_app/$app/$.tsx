import { createFileRoute, notFound } from "@tanstack/react-router"

import { RemoteMount } from "@/components/remote-mount"
import { remoteForApp } from "@/lib/remote-route"

export const Route = createFileRoute("/_app/$app/$")({
  beforeLoad: ({ params }) => {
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
