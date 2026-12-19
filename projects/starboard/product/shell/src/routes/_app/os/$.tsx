import { createFileRoute } from "@tanstack/react-router"

import { RemoteMount } from "@/components/remote-mount"

export const Route = createFileRoute("/_app/os/$")({
  component: OsMfeRemoteSplatRoute,
})

function OsMfeRemoteSplatRoute() {
  return <RemoteMount name="os-mfe" basepath="/os" />
}
